"""Real client handshake, capability check and read-only smoke test."""
import asyncio
import json
import sys
from pathlib import Path
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


async def check():
    params = StdioServerParameters(command=sys.executable,
                                   args=["-I", str(Path(__file__).with_name("server.py"))])
    async with stdio_client(params) as io, ClientSession(*io) as client:
        await client.initialize()
        tools = (await client.list_tools()).tools
        names = {"frigate_sequence","workshop_diary","camera_events","vehicle_history","vehicle_details","workshop_occupancy","system_health"}
        if {t.name for t in tools} != names or any(not t.annotations.readOnlyHint for t in tools):
            raise RuntimeError("Unexpected MCP permissions")

        async def read(args, name="workshop_diary"):
            result = await client.call_tool(name, args)
            if result.isError:
                raise RuntimeError("MCP read failed")
            return json.loads(result.content[0].text)

        for name in sorted(names - {"workshop_diary","frigate_sequence"}):
            result = await read({}, name)
            if name == "system_health":
                print(name, result)
            else:
                print(name, len(result.get("fordon", result.get("händelser", []))))
        if "--synthetic" in sys.argv:
            rows = (await read({}, "camera_events"))["händelser"]
            assert all("_id" not in r for r in rows)
            args = {"first":rows[1]["tid"],"second":rows[2]["tid"]}
            result = await client.call_tool("frigate_sequence",args)
            assert not result.isError, result.content[0].text[:200]
            assert [r.type for r in result.content]==["text","image","text","image"]
            assert all(r.mimeType=="image/jpeg" for r in result.content[1::2])
            print("2 x JPEG OK")
        data = await read({})
        print("MCP OK · workshop_diary · readOnlyHint=true")
        print(data["till"], "24h", data["senaste_24h"])
        for d, counts in data["dygn"].items():
            print(d, counts)
        for d, counts in reversed(list(data["dygn"].items())):
            if counts["in"] + counts["ut"]:
                if data["senaste_aktiva_dag"] != d or data["datum"] != d:
                    raise RuntimeError("Incorrect latest active day")
                timeline = data
                print("Senaste aktiva dag", d, "utelämnade", timeline["utelämnade"])
                for p in timeline["passager"]:
                    print(p["tid"], p["riktning"])
                break


if __name__ == "__main__":
    asyncio.run(asyncio.wait_for(check(), timeout=30))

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
        if len(tools) != 1 or tools[0].name != "workshop_diary" or not tools[0].annotations.readOnlyHint:
            raise RuntimeError("Unexpected MCP permissions")

        async def read(args):
            result = await client.call_tool("workshop_diary", args)
            if result.isError:
                raise RuntimeError("MCP read failed")
            return json.loads(result.content[0].text)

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

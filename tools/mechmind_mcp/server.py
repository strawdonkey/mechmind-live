"""Read-only local MCP server. No network listener or HA credentials."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from diary import report
from mcp.server.fastmcp import FastMCP
from mcp.types import ToolAnnotations

server = FastMCP("MechMind Live")


@server.tool(annotations=ToolAnnotations(readOnlyHint=True, destructiveHint=False,
                                        idempotentHint=True, openWorldHint=False))
def workshop_diary(day: str = "") -> str:
    """Läs registrerade in- och utpassager senaste 24 h och sju kalenderdagar.
    Utelämna day för sammanställning med tidslinje för senaste aktiva dagen.
    Ange YYYY-MM-DD endast för en annan dags tidslinje.
    Inga uppgifter om identitet, bemanning eller specifika arbetsmoment.
    """
    import json
    return json.dumps(report(day), ensure_ascii=False)


if __name__ == "__main__":
    server.run(transport="stdio")

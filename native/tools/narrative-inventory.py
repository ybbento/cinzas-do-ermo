"""Deterministic cross-reference inventory; reads only the shipped catalogue."""
import argparse
import json
from pathlib import Path

native = Path(__file__).resolve().parents[1]
catalog = json.loads((native / "data/catalog.json").read_text(encoding="utf-8"))
output = native / "design/world-inventory.json"
parser = argparse.ArgumentParser()
parser.add_argument("--check", action="store_true")
args = parser.parse_args()
def named(collection, fields):
    return {id: {k: item[k] for k in fields if k in item}
            for id, item in catalog[collection].items()}

regions = named("contracts", ["name", "biome", "boss", "desc", "palette", "roster"])
stories = {id: {"region": story["contract"], "title": story["title"],
                "speaker": story["speaker"],
                "choices": {c["id"]: {"effect": c["effect"], "stats": c["stats"]}
                            for c in story["choices"]}}
           for id, story in catalog["stories"].items()}
secrets = named("secretBosses", ["contract", "story", "title", "site", "hint", "reward"])
territories = named("warTerritories", ["post", "owner", "corruption", "mat", "boss"])
routes = named("tradeRoutes", ["name", "base"])
factions = named("factions", ["name", "desc", "regions"])
chains = {c["id"]: {"name": c["name"], "quests": [
    {k: q[k] for k in ("id", "name", "contract", "metric", "goal", "objective")}
    for q in c["quests"]]} for c in catalog["chains"]}
for region in regions.values():
    assert region["boss"] in catalog["monsters"], region
    assert all(r[0] in catalog["monsters"] for r in region["roster"]), region
for story in stories.values():
    assert story["region"] in regions and len(story["choices"]) >= 2, story
for secret in secrets.values():
    assert secret["story"] in stories and stories[secret["story"]]["region"] == secret["contract"], secret
for id, territory in territories.items():
    assert id in regions and territory["owner"] in {*factions, "wild"} and id in routes, id
for faction in factions.values():
    assert all(r in regions for r in faction["regions"]), faction
for chain in chains.values():
    assert all(q["contract"] in regions for q in chain["quests"]), chain
data = {"source": "native/data/catalog.json", "status": "catalogue snapshot; not new canon",
        "regions": regions, "stories": stories, "secrets": secrets,
        "territories": territories, "routes": routes, "factions": factions,
        "chains": chains, "heroes": named("heroes", ["name", "title", "role", "skill"]),
        "buildings": named("buildings", ["name", "desc"]), "endings": named("endings", ["name", "label"]),
        "profile_paths": ["legacy.choices", "legacy.discovered", "campaign", "settlement",
                          "war.regions", "trade", "night", "mastery", "bestiary"]}
content = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
if args.check:
    assert output.read_text(encoding="utf-8") == content, "Run narrative-inventory.py to review catalogue changes"
else:
    output.write_text(content, encoding="utf-8")
print(f"NARRATIVE INVENTORY: {len(regions)} regions, {len(stories)} stories, {len(secrets)} secrets, {len(chains)} chronicles")

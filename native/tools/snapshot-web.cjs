// Build-time only: the native runtime uses data.json and GDScript, never JS.
const fs=require("node:fs"), vm=require("node:vm"), path=require("node:path");
const root=path.resolve(__dirname,"../..");process.chdir(root);
const harness=fs.readFileSync("test/logic.cjs","utf8").split("const r=s=>")[0];
const src=harness+`\nconst catalog=vm.runInContext("JSON.stringify({heroes:CHARACTERS,monsters:MONSTERS,contracts:CONTRACTS,gear:GEAR,rarities:RARITIES,materials:MATERIALS,recipes:RECIPES,evolutions:EVOLUTIONS,upgrades:UPG,weaponPaths:WEAPON_PATHS,pathRequire:PATH_REQUIRE,titles:LEGEND_TITLES,daily:DAILY_GOALS,weekly:WEEKLY_GOALS,phaseNames:BOSS_PHASE_NAMES,enemyAtlases:ENEMY_ATLASES,defaultProfile:defaultProfile()})",cx);fs.writeFileSync("native/data/catalog.json",JSON.stringify(JSON.parse(catalog),null,2)+"\\n");`;
new Function("require",src)(require);

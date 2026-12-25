// Generate a public Scene SDK operation. Local receipts contain handles only
// in the generated operation. No account identifiers or URLs are embedded.
const fs = require('node:fs');
const path = require('node:path');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const dir = process.argv[2];
if (!dir) throw Error('Usage: node assemble.cjs <receipt directory containing parts/> [scale]');
const k = Number(process.argv[3] || 1);
if (!(k > 0 && k <= 2)) throw Error('Invalid scale');
const parts = read(path.join(dir, 'parts/manifest.json')).parts.slice();
for (const name of ['CollisionBase','CollisionUpper','Guards']) parts.push({ name, center: [0,0,0] });
const entries = parts.map(({name,center:[x,y,z]}) => {
    const receipt = read(path.join(dir, 'attach-' + name + '.json'));
    if (!receipt.ok || !receipt.data.result.root) throw Error('Missing attachment for ' + name);
    // Leave enough room in front of the jellyfish for the follow camera.
    const bell = name.startsWith('Jelly');
    return {name, handle: receipt.data.result.root, position: {
        x: -x, y: bell ? y - (name === 'Jelly3' ? .57 : .23) : y, z: bell ? z - 1.35 : z
    }};
});
if (new Set(entries.map(row => row.handle)).size !== entries.length) throw Error('Duplicate root');
async function assemble(scene, entries, scale) {
    const roots = await scene.nodes.query({name:{equals:'LeakHouse'}},{fields:['name','handle','parent'],limit:2});
    if (roots.items.length > 1) throw Error('Ambiguous root');
    const host = roots.items.length ? roots.items[0].handle : await scene.nodes.create({
        name:'LeakHouse',parent:await scene.nodes.create({name:'海盐公寓',parent:null})
    });
    const before = await scene.nodes.get(entries.map(e => e.handle), {fields:['name','handle','parent']});
    if (before.truncated || before.items.length !== entries.length) throw Error('Missing model');
    const attach = [];
    for (const {name,handle,parent} of before.items) {
        if ((parent && parent !== host) || (name !== 'Model' && entries.find(e => e.handle === handle).name !== name))
            throw Error('Unexpected model ' + handle);
        if (!parent) attach.push(handle);
    }
    if (attach.length) await scene.nodes.reparent({nodes:attach,parent:host,preserve:'local'});
    for (const {handle,name,position} of entries) {
        await scene.nodes.update([handle],{name,active:true});
        await scene.transforms.set({nodes:[handle],space:'local',scope:'subtree',value:{position}});
    }
    // The initial camera looks along +Z. Turn the whole house, including its
    // local triggers and the quay, so that the cutaway faces the player.
    await scene.transforms.set({nodes:[host],space:'local',scope:'subtree',value:{
        rotation:{x:0,y:1,z:0,w:0},scale:{x:scale,y:scale,z:scale}
    }});
    return {host,count:entries.length,scale};
}
fs.writeFileSync(path.join(dir,'assemble.js'),assemble.toString() + '\nreturn await assemble(scene,' + JSON.stringify(entries) + ',' + k + ');\n');

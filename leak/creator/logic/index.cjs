// Run locally to assemble a single Scene SDK transaction. This file never
// invokes the CLI, opens a workspace, imports a resource or uploads anything.
const fs = require('node:fs');
const path = require('node:path');

// The following functions are serialized into the editor's public JS sandbox.
// They have no external dependencies; scene supplies the official Scene SDK.
async function installLeak(scene, host, models, sources) {
    const controls = ['Water', 'Whale', 'Jelly1', 'Jelly2', 'Jelly3', 'Valve', 'Cloud', 'Shower', 'Rainbow'];
    const gates = ['Gate1', 'Gate2', 'Gate3', 'Gate4'];
    if (!host || !models || controls.some(key => !models[key]))
        throw new Error('Expected LeakHouse and nine independent model instances.');
    // The collider meshes keep their physics, but must never be drawn. A
    // compressed or missing alpha texture should not turn them into walls.
    for (const name of ['CollisionBase', 'CollisionUpper', 'Guards']) {
        if (models[name]) controls.push(name);
    }
    if (gates.some(key => models[key]) && !gates.every(key => models[key]))
        throw new Error('Provide all four gate instances, or omit them for clue-only stair landings.');
    if (gates.every(key => models[key])) controls.push(...gates);
    const viewNodes = controls.map(key => models[key]);
    if (new Set([host, ...viewNodes]).size !== viewNodes.length + 1)
        throw new Error('Duplicate LeakHouse or model instance handle.');
    const check = await scene.nodes.get(viewNodes, {fields: ['handle', 'parent', 'active']});
    if (check.items.length !== viewNodes.length || check.items.some(node => node.parent !== host))
        throw new Error('Each interactive model must be a direct child of LeakHouse.');
    const type = 'triggerData';
    const schema = await scene.components.schema(type);
    if (!schema.writable) throw new Error('SDK does not support editable Box Triggers.');
    const prior = await scene.nodes.query({subtree: host, name: {equals: 'LeakStop1'}}, {limit: 1});
    if (prior.items.length) throw new Error('Logic already installed. Edit the existing scripts instead.');

    // Copy the local Lua sources as ordinary scripts. The SDK creates and owns
    // the id/referenceName headers and the actual script/instance handles.
    const story = await scene.scripts.create({path: sources.directory + 'leak-story.lua', content: sources.story});
    if (!story.referenceName || !story.handle) throw new Error('Missing SDK script receipt.');
    const copy = (file, src) => scene.scripts.create({
        path: sources.directory + file,
        content: src.replace('"leak-story.lua"', JSON.stringify(story.referenceName))
    });
    const action = await copy('leak-action.lua', sources.action);
    const part = await copy('leak-part.lua', sources.part);
    await scene.scripts.setScopeRole({ nodes: [host], role: 'host' });
    await scene.scripts.bind({nodes: [host], script: story.handle});

    // Local metres relative to the apartment origin. Source coordinates use
    // Three.js +Z towards the quay; the WPrefab GLB importer reflects X.
    // First seven points serve the clues. The remaining four are hints only.
    const points = [
        [-1, 0, 1.15, 3.1, 3.4], [1.3, 1, 1.35, 3, 3.2], [1.95, 2, 1.35, 3.2, 3.3],
        [-1, 3, 1.15, 2.05, 3.2], [-3.86, 3, 1.15, 2.05, 3.2], [2.41, 3, 1.15, 2.05, 3.2],
        [1, 4, 1.24, 3.1, 3.1]
    ];
    for (let i = 0; i < 4; i++) points.push([6.71, i, 3.29, 2.66, 1.46]);
    const stops = [];
    for (let i = 0; i < points.length; i++) {
        const [x, floor, z, width, depth] = points[i];
        const node = await scene.nodes.create({name: 'LeakStop' + (i + 1), parent: host});
        await scene.transforms.set({
            nodes: [node], space: 'local', scope: 'subtree',
            value: { position: {x: -x, y: floor * 4.5 + 1, z} }
        });
        const result = await scene.components.get({nodes: [node], type});
        if (result.items.length !== 1) throw new Error('No trigger readback for stop ' + (i + 1));
        const values = [{shape: 'box', enabled: true, center: {x: 0, y: 0, z: 0}, size: {x: width, y: 2, z: depth}}];
        const options = {nodes: [node], type, values};
        if (result.items[0].values === null) await scene.components.add(options);
        else await scene.components.set(options);
        await scene.scripts.setScopeRole({nodes: [node], role: 'resource'});
        await scene.scripts.bind({nodes: [node], script: action.handle, params: {Station: i + 1}});
        stops.push(node);
    }
    // All resource roots remain active. The Rainbow's renderers start hidden
    // so its local script can observe the valve's final turn and show it.
    await scene.nodes.update(viewNodes, {active: true});
    for (const key of controls)
        await scene.scripts.bind({nodes: [models[key]], script: part.handle, params: {Part: key}});

    const read = await scene.components.get({nodes: stops, type});
    if (read.items.length !== stops.length || read.items.some(row =>
        !row.values || row.values.length !== 1 || !row.values[0].enabled || row.values[0].shape !== 'box'))
        throw new Error('Box trigger verification failed.');
    return { host, scripts: [story, action, part], stops, controls };
}

async function discoverLeak(scene, sources) {
    const fields = ['handle', 'name', 'parent', 'active'];
    const found = await scene.nodes.query({name: {equals: 'LeakHouse'}}, {fields, limit: 2});
    if (found.items.length !== 1 || found.truncated || !found.items[0].active)
        throw new Error('Expected exactly one active LeakHouse root.');
    const host = found.items[0].handle;
    const models = {};
    let cursor;
    do {
        const page = await scene.nodes.query({subtree: host}, cursor ? {fields, limit: 50, cursor} : {fields, limit: 50});
        for (const node of page.items) {
            if (node.parent !== host) continue;
            if (models[node.name]) throw new Error('Duplicate instance: ' + node.name);
            models[node.name] = node.handle;
        }
        cursor = page.nextCursor;
        if (page.truncated && !cursor) throw new Error('Incomplete LeakHouse hierarchy readback.');
    } while (cursor);
    return await installLeak(scene, host, models, sources);
}

function statement(host, parts, prefab) {
    if (prefab && !/^[A-Za-z0-9_-]+$/.test(prefab)) throw Error('Invalid prefab identifier.');
    const sources = {directory: prefab ? 'wprefabs/' + prefab + '/scripts/' : 'scripts/'};
    for (const key of ['story', 'action', 'part']) {
        const source = fs.readFileSync(path.join(__dirname, 'leak-' + key + '.lua'), 'utf8');
        if (/^---@(id|referenceName)\b/m.test(source)) throw new Error('Source must omit SDK-managed headers.');
        sources[key] = source;
    }
    const preamble = installLeak.toString() + '\n';
    const payload = JSON.stringify(sources);
    if (host === undefined && parts === undefined)
        return preamble + discoverLeak.toString() + '\nconst leakLogic = await discoverLeak(scene, ' + payload + ');\n';
    if (![host, parts].every(name => typeof name === 'string' && /^[a-zA-Z_][a-zA-Z_0-9]*$/.test(name)))
        throw new Error('Pass two Scene SDK variable names for the host handle and model handles.');
    return preamble + 'const leakLogic = await installLeak(scene, ' + host + ', ' + parts + ', ' + payload + ');\n';
}

module.exports = {statement};
if (require.main === module) {
    if (!process.argv[2] || !process.argv[3]) throw new Error('Usage: node leak/creator/logic/index.cjs output.js prefabId');
    fs.writeFileSync(process.argv[2], statement(undefined, undefined, process.argv[3]) + 'return leakLogic;\n');
}

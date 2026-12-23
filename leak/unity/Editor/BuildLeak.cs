// Unity editor only. The uploaded world uses SDK components and LeakStation.lua.
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.SceneManagement;

public sealed class BuildLeak
{
    const string Source = "Assets/Leak/";
    const string Examples = "Assets/DouyinVCreateSDK/World/Examples/";
    const float Storey = 4.5f;
    const int PaletteWidth = 128;

    readonly Dictionary<Color32, int> colours = new Dictionary<Color32, int>();
    readonly Dictionary<int, Material> surfaces = new Dictionary<int, Material>();
    readonly Dictionary<string, Transform> groups = new Dictionary<string, Transform>();
    readonly Vector3 valvePivot = new Vector3(1, 19.4f, -.8f);
    Texture2D palette;
    Material amber, petrol;
    string output;
    Transform building;
    Type objectType, scriptType;
    UnityEngine.Object lua;
    Font font;

    [MenuItem("Tools/漏水公寓/生成造世界场景")]
    public static void Build()
    {
        if (EditorApplication.isPlayingOrWillChangePlaymode)
            throw new InvalidOperationException("请先停止预览。");
        new BuildLeak().Create();
    }

    static GameObject Example(string path)
    {
        var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(Examples + path + ".prefab");
        if (prefab == null)
            throw new InvalidOperationException("请完整导入造世界 SDK 2.23.2 的 Examples 和 WorldResources，缺少 " + path);
        return prefab;
    }

    // Use the SDK's own reference prefabs so no assembly names or file IDs are hard-coded.
    static MonoBehaviour WithField(GameObject prefab, string field)
    {
        foreach (var component in prefab.GetComponents<MonoBehaviour>())
            if (component != null && new SerializedObject(component).FindProperty(field) != null)
                return component;
        throw new InvalidOperationException("请核对 SDK 版本及导入结果，找不到 " + prefab.name + "." + field);
    }

    void Create()
    {
        var world = Example("DouyinWorldRoot/DouyinWorldRoot");
        var demo = Example("DouyinEndZone/DouyinEndZone");
        objectType = WithField(demo, "NetGUID").GetType();
        var sample = WithField(demo, "ScriptAsset");
        scriptType = sample.GetType();
        var reference = new SerializedObject(sample).FindProperty("ScriptAsset").objectReferenceValue;
        if (reference == null) throw new InvalidOperationException("SDK 示例 Lua 尚未导入，请等待编译完成。");
        lua = AssetDatabase.LoadAssetAtPath(Source + "LeakStation.lua", reference.GetType());
        if (lua == null) throw new InvalidOperationException("请将完整文件夹复制为 Assets/Leak 并重新导入 LeakStation.lua。");
        font = Example("DouyinNameBoard/DouyinNameBoard").GetComponentInChildren<UnityEngine.UI.Text>(true).font;
        if (!File.Exists(Source + "World.bytes"))
            throw new FileNotFoundException("缺少网格", Source + "World.bytes");
        if (!Application.isBatchMode && !EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
        if (Application.isBatchMode && Enumerable.Range(0, SceneManager.sceneCount).Any(i => SceneManager.GetSceneAt(i).isDirty))
            throw new InvalidOperationException("有未保存场景，请先保存。");
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        output = AssetDatabase.GUIDToAssetPath(AssetDatabase.CreateFolder("Assets/Leak", "Built"));
        if (string.IsNullOrEmpty(output)) throw new IOException("无法创建 Assets/Leak/Built");
        var root = (GameObject)PrefabUtility.InstantiatePrefab(world, scene);
        // DouyinWorldRoot's sample spawn list points at its own transform.
        root.transform.SetPositionAndRotation(new Vector3(-3.7f, .16f, -2.5f), Quaternion.Euler(0, 49, 0));
        var descriptor = WithField(root, "Spawns");
        var spawn = new SerializedObject(descriptor);
        var spawns = spawn.FindProperty("Spawns");
        spawns.arraySize = 1;
        spawns.GetArrayElementAtIndex(0).objectReferenceValue = root.transform;
        spawn.FindProperty("RespawnHeightY").floatValue = -3f;
        spawn.ApplyModifiedPropertiesWithoutUndo();

        building = Node(null, "Leak");
        groups["Architecture"] = Node(building, "Architecture");
        groups["Wet"] = Node(building, "Wet");
        foreach (var id in new[] { "Fish", "Whale", "Jelly" }) groups[id] = Node(groups["Wet"], id);
        groups["Sunny"] = Node(building, "Sunny");
        groups["Sunny"].gameObject.SetActive(false);
        groups["Valve"] = Node(building, "Valve");
        groups["Valve"].localPosition = valvePivot;
        AddGeometry();
        AddColliders();
        AddStory();
        AddLight();
        AssetDatabase.SaveAssets();
        if (!EditorSceneManager.SaveScene(scene, output + "/Leak.unity"))
            throw new IOException("未能保存场景。");
        Selection.activeTransform = building;
        if (SceneView.lastActiveSceneView != null)
            SceneView.lastActiveSceneView.LookAt(new Vector3(0, 10, 0), Quaternion.Euler(12, -20, 0), 14f);
        Debug.Log("造世界场景已保存到 " + scene.path + "。请运行 SDK 资源检查和虚拟调试器。");
    }

    static Transform Node(Transform parent, string name)
    {
        var t = new GameObject(name).transform;
        t.SetParent(parent, false);
        return t;
    }

    static string GroupFor(string name)
    {
        foreach (var id in new[] { "Fish", "Whale", "Jelly" })
            if (name.StartsWith("wet/" + id, StringComparison.OrdinalIgnoreCase)) return id;
        if (name.StartsWith("wet/", StringComparison.Ordinal)) return "Wet";
        if (name.StartsWith("Sunny", StringComparison.Ordinal)) return "Sunny";
        if (name.StartsWith("Valve", StringComparison.Ordinal)) return "Valve";
        return "Architecture";
    }

    Material Surface(int opacity)
    {
        Material m;
        if (surfaces.TryGetValue(opacity, out m)) return m;
        bool solid = opacity == 8;
        var shader = Shader.Find("Douyin/World/ENV/World_Lit" + (solid ? "" : "_AlphaBlend"));
        if (!shader) throw new InvalidOperationException("请导入 SDK 的 World_Lit 着色器并使用 URP。");
        m = new Material(shader) { name = "Palette_" + opacity };
        m.SetTexture(solid ? "_BasecoloTex_AMeta" : "_BaseTex_AMeta", palette);
        m.SetColor("_BaseColor", Color.white);
        m.SetFloat("_Metallic", 0);
        m.SetFloat("_NormalScale", 0);
        m.SetFloat("_Smoothness", solid ? .16f : .36f);
        m.SetFloat("_CullMode", 0);
        if (!solid)
        {
            m.SetFloat("_Transparency", 0);
            m.SetFloat("_AlphaBase", opacity / 8f);
        }
        else
        {
            m.SetTexture("_Emission", palette);
            m.SetFloat("_EmissionPower", .1f);
        }
        surfaces[opacity] = m;
        AssetDatabase.CreateAsset(m, output + "/" + m.name + ".mat");
        return m;
    }

    Material Accent(string name, Color colour)
    {
        var m = new Material(Surface(8)) { name = name };
        m.SetTexture("_BasecoloTex_AMeta", Texture2D.whiteTexture);
        m.SetTexture("_Emission", Texture2D.whiteTexture);
        m.SetColor("_BaseColor", colour);
        m.SetColor("_EmissionColor", colour);
        m.SetFloat("_EmissionPower", .42f);
        AssetDatabase.CreateAsset(m, output + "/" + name + ".mat");
        return m;
    }

    // Each source primitive has a flat colour. Point-sampled UVs let all rooms
    // share the official World_Lit shader, which does not read vertex colours.
    Vector2 Swatch(Color32 c)
    {
        int i;
        c.a = 255;
        if (!colours.TryGetValue(c, out i))
        {
            i = colours.Count;
            if (i >= PaletteWidth * PaletteWidth) throw new InvalidDataException("颜色数量超出调色板。");
            colours.Add(c, i);
        }
        return new Vector2((i % PaletteWidth + .5f) / PaletteWidth, (i / PaletteWidth + .5f) / PaletteWidth);
    }

    static Vector3 ReadVector(BinaryReader r)
    {
        return new Vector3(r.ReadSingle(), r.ReadSingle(), -r.ReadSingle());
    }

    void AddGeometry()
    {
        palette = new Texture2D(PaletteWidth, PaletteWidth, TextureFormat.RGBA32, false, false)
        {
            filterMode = FilterMode.Point, wrapMode = TextureWrapMode.Clamp, name = "LeakPalette"
        };
        AssetDatabase.CreateAsset(palette, output + "/Palette.asset");
        using (var r = new BinaryReader(File.OpenRead(Source + "World.bytes")))
        {
            if (Encoding.ASCII.GetString(r.ReadBytes(4)) != "LEK1") throw new InvalidDataException("网格版本错误");
            int count = r.ReadInt32();
            if (count < 1 || count > 4096) throw new InvalidDataException("批次数量错误");
            for (int i = 0; i < count; i++) ReadBatch(r, i);
            if (r.BaseStream.Position != r.BaseStream.Length) throw new InvalidDataException("网格末尾有额外数据");
        }
        AddIsland();
        var pixels = new Color32[PaletteWidth * PaletteWidth];
        foreach (var swatch in colours) pixels[swatch.Value] = swatch.Key;
        palette.SetPixels32(pixels);
        palette.Apply(false, false);
        EditorUtility.SetDirty(palette);
        foreach (var m in surfaces.Values) EditorUtility.SetDirty(m);
        amber = Accent("Beacon", new Color32(255, 178, 34, 255));
        petrol = Accent("Barrier", new Color32(24, 62, 70, 255));
    }

    // One backdrop mesh keeps the view through all eight arched windows open.
    void AddIsland()
    {
        var vertices = new List<Vector3>();
        var normals = new List<Vector3>();
        var uv = new List<Vector2>();
        var triangles = new List<int>();
        Action<Vector3, Vector3, Color32> hill = (center, radius, colour) =>
        {
            const int sides = 9, bands = 5;
            Vector2 pixel = Swatch(colour);
            int start = vertices.Count;
            for (int j = 0; j <= bands; j++)
            {
                float pitch = Mathf.PI * (j / (float)bands - .5f);
                for (int k = 0; k < sides; k++)
                {
                    float a = k * 2 * Mathf.PI / sides;
                    var d = new Vector3(Mathf.Sin(a) * Mathf.Cos(pitch), Mathf.Sin(pitch), Mathf.Cos(a) * Mathf.Cos(pitch));
                    vertices.Add(center + Vector3.Scale(d, radius));
                    normals.Add(new Vector3(d.x / radius.x, d.y / radius.y, d.z / radius.z).normalized);
                    uv.Add(pixel);
                    if (j == bands) continue;
                    int u = start + j * sides + k, v = start + j * sides + (k + 1) % sides;
                    if (j > 0) triangles.AddRange(new[] { u, v, u + sides });
                    if (j < bands - 1) triangles.AddRange(new[] { v, v + sides, u + sides });
                }
            }
        };
        hill(new Vector3(0, -2.65f, 0), new Vector3(120, 1, 120), new Color32(38, 189, 207, 255));
        hill(new Vector3(.8f, -1.65f, 0), new Vector3(11.6f, 1.32f, 8.6f), new Color32(251, 206, 139, 255));
        var mint = new Color32(74, 187, 151, 255);
        var leaf = new Color32(110, 204, 114, 255);
        var vanilla = new Color32(255, 252, 237, 255);
        for (int i = 0; i < 10; i++)
        {
            float a = i * Mathf.PI / 5f;
            var p = new Vector3(30 * Mathf.Cos(a), -2, 32 * Mathf.Sin(a));
            hill(p, new Vector3(6, 3 + i % 4, 5), mint);
            hill(p + Vector3.right * 4, new Vector3(4, 2 + i % 3, 4), leaf);
            var q = p + new Vector3(1, 10 + i % 4 * 4.3f, 0);
            hill(q, new Vector3(4, 1.05f, 2.2f), vanilla);
            hill(q + Vector3.up, new Vector3(2.12f, 1.74f, 1.98f), vanilla);
            hill(q + Vector3.right * 2.9f, new Vector3(2.45f, 1.29f, 1.56f), vanilla);
        }
        for (int s = -1; s <= 1; s += 2)
            for (int i = 0; i < 6; i++)
                hill(new Vector3(1 + s * 8.14f, -.39f, -3.71f + 1.47f * i),
                    new Vector3(.83f, .88f + i % 3 * .33f, 1.15f), i % 2 == 0 ? mint : leaf);
        var island = new Mesh { name = "Tide" };
        island.SetVertices(vertices);
        island.SetNormals(normals);
        island.SetUVs(0, uv);
        island.SetTriangles(triangles, 0);
        island.RecalculateBounds();
        AssetDatabase.CreateAsset(island, output + "/Tide.asset");
        var view = Node(groups["Architecture"], "Tide").gameObject;
        view.AddComponent<MeshFilter>().sharedMesh = island;
        view.AddComponent<MeshRenderer>().sharedMaterial = Surface(8);
    }

    void ReadBatch(BinaryReader r, int id)
    {
        int size = r.ReadInt32();
        if (size < 0 || size > 4096) throw new InvalidDataException("网格名称长度错误");
        string name = Encoding.UTF8.GetString(r.ReadBytes(size));
        int nv = r.ReadInt32(), ni = r.ReadInt32();
        if (nv <= 0 || ni <= 0 || ni % 3 != 0 || 28L * nv + 4L * ni > r.BaseStream.Length - r.BaseStream.Position)
            throw new InvalidDataException("网格长度错误 " + name);
        var target = GroupFor(name);
        var pos = new Vector3[nv];
        var norm = new Vector3[nv];
        var uv = new Vector2[nv];
        var alpha = new int[nv];
        for (int i = 0; i < nv; i++)
        {
            pos[i] = ReadVector(r) - groups[target].position;
            norm[i] = ReadVector(r).normalized;
            var c = new Color32(r.ReadByte(), r.ReadByte(), r.ReadByte(), r.ReadByte());
            uv[i] = Swatch(c);
            alpha[i] = Mathf.Clamp(Mathf.RoundToInt(c.a * 8 / 255f), 1, 8);
        }
        var triangles = new SortedDictionary<int, List<int>>();
        for (int i = 0; i < ni; i += 3)
        {
            int a = r.ReadInt32(), b = r.ReadInt32(), c = r.ReadInt32();
            if ((uint)a >= nv || (uint)b >= nv || (uint)c >= nv) throw new InvalidDataException("索引越界 " + name);
            if (uv[a] != uv[b] || uv[a] != uv[c]) throw new InvalidDataException("三角形存在渐变色 " + name);
            List<int> indices;
            if (!triangles.TryGetValue(alpha[a], out indices)) triangles.Add(alpha[a], indices = new List<int>());
            indices.Add(a);
            indices.Add(c);
            indices.Add(b);
        }
        var mesh = new Mesh { name = name.Replace('/', '_'), indexFormat = nv > 65535 ? IndexFormat.UInt32 : IndexFormat.UInt16 };
        mesh.vertices = pos;
        mesh.normals = norm;
        mesh.uv = uv;
        // UVs are constant per triangle. Supply a stable tangent basis explicitly.
        mesh.tangents = norm.Select(n =>
        {
            var t = Vector3.Cross(Mathf.Abs(n.y) > .9f ? Vector3.right : Vector3.up, n).normalized;
            return new Vector4(t.x, t.y, t.z, 1);
        }).ToArray();
        mesh.subMeshCount = triangles.Count;
        int slot = 0;
        foreach (var sub in triangles.Values) mesh.SetTriangles(sub, slot++);
        mesh.RecalculateBounds();
        AssetDatabase.CreateAsset(mesh, output + "/Room_" + id.ToString("D3") + ".asset");
        var part = Node(groups[target], mesh.name).gameObject;
        part.AddComponent<MeshFilter>().sharedMesh = mesh;
        var renderer = part.AddComponent<MeshRenderer>();
        renderer.sharedMaterials = triangles.Keys.Select(Surface).ToArray();
        renderer.shadowCastingMode = ShadowCastingMode.Off;
    }

    static BoxCollider Box(Transform parent, string name, Vector3 center, Vector3 size)
    {
        var node = Node(parent, name);
        node.localPosition = center;
        var col = node.gameObject.AddComponent<BoxCollider>();
        col.size = size;
        return col;
    }

    void AddColliders()
    {
        var walls = Node(building, "Collision");
        for (int i = 0; i < 5; i++)
        {
            float f = i * Storey;
            Box(walls, "Floor", new Vector3(0, f - .1f, 0), new Vector3(12, .2f, 8));
            foreach (int side in new[] { -1, 1 })
                Box(walls, "Landing", new Vector3(7.2f, f - .1f, side * 3.5f), new Vector3(2.4f, .2f, 1.7f));
            if (i == 4) continue;
            float length = Mathf.Sqrt(5.3f * 5.3f + Storey * Storey);
            var slope = Quaternion.Euler(-Mathf.Atan2(Storey, 5.3f) * Mathf.Rad2Deg, 0, 0);
            var center = new Vector3(7.2f, f + Storey / 2, 0);
            var ramp = Box(walls, "Stair", center - slope * Vector3.up * .09f, new Vector3(2.4f, .18f, length));
            ramp.transform.localRotation = slope;
        }
        foreach (int side in new[] { -1, 1 })
        {
            Box(walls, "Facade", new Vector3(0, 11, side * 4.04f), new Vector3(12.08f, 23, .12f));
            Box(walls, "Balcony", new Vector3(7.2f, 11, side * 4.37f), new Vector3(2.48f, 23, .16f));
        }
        Box(walls, "West", new Vector3(-6, 11, 0), new Vector3(.2f, 23, 8.1f));
        Box(walls, "East", new Vector3(8.38f, 11, 0), new Vector3(.15f, 23, 8.85f));
        Box(walls, "Stairwell", new Vector3(6, 11, 0), new Vector3(.11f, 23, 5.22f));
        Box(walls, "Bottom", new Vector3(7.2f, 1.6f, 2.6f), new Vector3(2.4f, 3.3f, .12f));
        Box(walls, "Roof", new Vector3(7.2f, 19.7f, -2.6f), new Vector3(2.4f, 3.4f, .12f));
        Box(walls, "Sofa", new Vector3(-2.73f, .68f, 1.93f), new Vector3(3.63f, 1.36f, 1.73f));
        Box(walls, "Library", new Vector3(.12f, 1.23f, 3.16f), new Vector3(2.12f, 2.46f, .85f));
        Box(walls, "TV", new Vector3(2.98f, 1.14f, 1.43f), new Vector3(2.66f, 2.28f, 1.12f))
            .transform.localRotation = Quaternion.Euler(0, 15.6f, 0);
        Box(walls, "Jetty", new Vector3(-2.99f, 5.04f, 2.1f), new Vector3(4.46f, 1.08f, 2.62f));
        Box(walls, "Kitchen", new Vector3(1.64f, 5.1f, 2.89f), new Vector3(5.1f, 1.2f, 1.4f));
        Box(walls, "Bucket", new Vector3(-1, .5f, -.6f), new Vector3(.78f, 1, .78f));
        Box(walls, "Treasure", new Vector3(-4.13f, 9.8f, -.18f), new Vector3(1.72f, 1.56f, 1.04f))
            .transform.localRotation = Quaternion.Euler(0, -20, 0);
        Box(walls, "Cistern", new Vector3(-3.54f, 19.75f, 2.32f), new Vector3(2.55f, 3.5f, 2.52f));
        Box(walls, "Tap", new Vector3(1, 19, -.42f), new Vector3(1, 2, .67f));
        for (int i = 2; i <= 3; i++)
            Box(walls, "Reef", new Vector3(-.9f, i * Storey + .6f, 2.7f), new Vector3(9.62f, 1.2f, 2.06f));
    }

    static Transform Block(Transform parent, Vector3 point, Vector3 size, Material mat)
    {
        var cube = GameObject.CreatePrimitive(PrimitiveType.Cube);
        UnityEngine.Object.DestroyImmediate(cube.GetComponent<Collider>());
        cube.transform.SetParent(parent, false);
        cube.transform.localPosition = point;
        cube.transform.localScale = size;
        cube.GetComponent<MeshRenderer>().sharedMaterial = mat;
        return cube.transform;
    }

    void AddStory()
    {
        // Stations 6 and 7 are the two side lanterns of the fourth-floor puzzle.
        var x = new[] { -1f, 1.3f, 1.95f, -1f, 1f, -3.86f, 2.41f };
        var z = new[] { -.6f, -1f, -.9f, -.5f, -.8f, -.46f, -.5f };
        var cue = new[] { 1.65f, 1.27f, 2.23f, 3.06f, 2.23f, 2.88f, 3.43f };
        var floors = new[] { 0, 1, 2, 3, 4, 3, 3 };
        var path = Node(groups["Wet"], "LightPath");
        for (int j = 0; j < 7; j++)
            for (int s = -1; s <= 1; s += 2)
                Block(path, new Vector3(-.45f + j * .97f, 14.63f, -2.14f - .09f * s), new Vector3(.28f, .046f, .068f), amber)
                    .localRotation = Quaternion.Euler(0, 36 * s, 0);
        path.gameObject.SetActive(false);
        for (int i = 0; i < x.Length; i++)
        {
            int n = i + 1;
            float f = floors[i] * Storey;
            float width = floors[i] == 3 ? 1.96f : 3.25f;
            var station = Box(building, "Station" + n, new Vector3(x[i], f + 1, z[i]), new Vector3(width, 2, 3.3f));
            station.isTrigger = true;
            if (floors[i] == 3)
            {
                var lantern = Node(groups["Wet"], "Lantern" + n);
                lantern.localPosition = new Vector3(x[i], f + cue[i] - .24f, z[i]);
                for (int k = 0; k < 12; k++)
                {
                    float angle = k * Mathf.PI / 6;
                    var p = new Vector3(Mathf.Cos(angle) * .62f, 0, Mathf.Sin(angle) * .62f);
                    Block(lantern, p, new Vector3(.06f, .07f, .34f), amber)
                        .localRotation = Quaternion.Euler(0, -k * 30, 0);
                }
                lantern.gameObject.SetActive(false);
            }
            var obj = station.gameObject;
            obj.AddComponent(objectType);
            var component = obj.AddComponent(scriptType);
            var so = new SerializedObject(component);
            so.FindProperty("ScriptAsset").objectReferenceValue = lua;
            so.ApplyModifiedPropertiesWithoutUndo();
            if (new SerializedObject(component).FindProperty("ScriptAsset").objectReferenceValue != lua)
                throw new InvalidOperationException("请核对 Station" + n + " 的 SDK 脚本绑定。");

            var marker = Node(building, "Beacon" + n);
            marker.localPosition = station.transform.localPosition + new Vector3(0, cue[i] - 1, -.54f);
            for (int s = -1; s <= 1; s += 2)
                Block(marker, new Vector3(.11f * s, 0, 0), new Vector3(.36f, .09f, .105f), amber)
                    .localRotation = Quaternion.Euler(0, 0, 38 * s);
            marker.gameObject.SetActive(i == 0);
            if (i >= 4) continue;
            var gate = Box(building, "Gate" + n, new Vector3(7.2f, f + 1.28f, -2.56f), new Vector3(2.4f, 2.56f, .12f));
            Block(gate.transform, new Vector3(0, -.32f, 0), new Vector3(2.4f, .2f, .12f), petrol);
            for (int j = -3; j <= 3; j++)
                Block(gate.transform, new Vector3(j * .31f, -.32f, -.063f), new Vector3(.14f, .2f, .02f), amber)
                    .localRotation = Quaternion.Euler(0, 0, -16);
        }
        var hud = new GameObject("HUD", typeof(RectTransform), typeof(Canvas), typeof(UnityEngine.UI.CanvasScaler));
        hud.transform.SetParent(building, false);
        hud.GetComponent<Canvas>().renderMode = RenderMode.ScreenSpaceOverlay;
        var scale = hud.GetComponent<UnityEngine.UI.CanvasScaler>();
        scale.uiScaleMode = UnityEngine.UI.CanvasScaler.ScaleMode.ScaleWithScreenSize;
        scale.referenceResolution = new Vector2(750, 1334);
        scale.matchWidthOrHeight = .5f;
        var panel = new GameObject("Panel", typeof(RectTransform), typeof(UnityEngine.UI.Image)).GetComponent<RectTransform>();
        panel.SetParent(hud.transform, false);
        panel.anchorMin = panel.anchorMax = new Vector2(.5f, .82f);
        panel.anchoredPosition = Vector2.zero;
        panel.sizeDelta = new Vector2(530, 64);
        var bg = panel.GetComponent<UnityEngine.UI.Image>();
        bg.color = new Color32(14, 51, 61, 217);
        bg.raycastTarget = false;
        var hint = new GameObject("Hint", typeof(RectTransform), typeof(UnityEngine.UI.Text)).GetComponent<UnityEngine.UI.Text>();
        hint.transform.SetParent(panel, false);
        hint.rectTransform.sizeDelta = panel.sizeDelta;
        hint.rectTransform.anchoredPosition = Vector2.zero;
        hint.font = font;
        hint.fontSize = 25;
        hint.alignment = TextAnchor.MiddleCenter;
        hint.color = new Color32(255, 247, 219, 255);
        hint.raycastTarget = false;
        hint.text = "1F   楼下说漏水了，去看看接水桶";
    }

    void AddLight()
    {
        var light = Node(building, "Afternoon").gameObject.AddComponent<Light>();
        light.type = LightType.Directional;
        light.color = new Color32(255, 237, 211, 255);
        light.intensity = 1.1f;
        light.transform.localRotation = Quaternion.Euler(45, 32, 0);
        RenderSettings.sun = light;
        RenderSettings.ambientMode = AmbientMode.Trilight;
        RenderSettings.ambientSkyColor = new Color32(202, 234, 255, 255);
        RenderSettings.ambientEquatorColor = new Color32(183, 203, 214, 255);
        RenderSettings.ambientGroundColor = new Color32(255, 212, 181, 255);
    }
}

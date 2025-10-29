import React, { useState, useCallback } from "react";
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
} from "reactflow";
import "reactflow/dist/style.css";
import { toPng } from "html-to-image";

function JsonTreeVisualizer() {
  const [jsonInput, setJsonInput] = useState(`{
  "user": {
    "id": 1,
    "name": "John",
    "address": { "city": "Delhi", "country": "India" }
  },
  "items": ["apple", "banana"]
}`);
  const [message, setMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const { setCenter } = useReactFlow();

  // Generate JSON tree nodes & edges
  const generateTree = useCallback(() => {
    let parsed;
    try {
      parsed = JSON.parse(jsonInput);
    } catch {
      setMessage("❌ Invalid JSON format!");
      return;
    }

    let idCounter = 1;
    const nodesArray = [];
    const edgesArray = [];

    // Recursive traversal to build tree
    const traverse = (obj, parentId = null, path = "$", x = 0, y = 0) => {
      const id = `${idCounter++}`;
      let nodeColor = "#8b5cf6";
      let label = "";
      let type = "object";

      if (Array.isArray(obj)) {
        nodeColor = "#10b981";
        label = path.split(".").pop() || "array";
        type = "array";
      } else if (typeof obj === "object" && obj !== null) {
        nodeColor = "#8b5cf6";
        label = path.split(".").pop() || "object";
        type = "object";
      } else {
        nodeColor = "#f59e0b";
        label = `${path.split(".").pop()}: ${JSON.stringify(obj)}`;
        type = "primitive";
      }

      nodesArray.push({
        id,
        position: { x, y },
        data: { label, type, path, value: obj },
        style: {
          background: nodeColor,
          color: "#fff",
          padding: 8,
          borderRadius: 8,
          border: "1px solid #555",
          fontSize: 12,
          width: 140,
          textAlign: "center",
        },
      });

      if (parentId) {
        edgesArray.push({
          id: `${parentId}-${id}`,
          source: parentId,
          target: id,
          type: "straight",
          style: { stroke: "#fff", strokeWidth: 2 },
        });
      }

      if (typeof obj === "object" && obj !== null) {
        const entries = Array.isArray(obj)
          ? obj.map((v, i) => [i, v])
          : Object.entries(obj);

        const totalHeight = entries.length * 100;
        entries.forEach(([key, value], i) => {
          const offsetY = y - totalHeight / 2 + i * 120;
          traverse(value, id, `${path}.${key}`, x + 250, offsetY);
        });
      }
    };

    traverse(parsed);
    setNodes(nodesArray);
    setEdges(edgesArray);
    setMessage("✅ Tree generated successfully!");
  }, [jsonInput, setNodes, setEdges]);

  // Clear all
  const handleClear = () => {
    setJsonInput("");
    setNodes([]);
    setEdges([]);
    setMessage("");
    setSearchTerm("");
  };

  // 🔹 FIXED: Download Tree with connections visible
  const handleDownload = () => {
    const element = document.getElementById("reactflow-wrapper");
    toPng(element, { backgroundColor: "#000" })
      .then((dataUrl) => {
        const link = document.createElement("a");
        link.download = "json-tree.png";
        link.href = dataUrl;
        link.click();
      })
      .catch((err) => console.error("Image download failed:", err));
  };

  // Search node by key/path/value
  const handleSearch = () => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) {
      setMessage("⚠️ Please enter a search term");
      return;
    }

    let foundCount = 0;
    let firstMatchNode = null;

    setNodes((nds) =>
      nds.map((node) => {
        let updatedStyle = { ...node.style, border: "1px solid #555" };
        const isMatch =
          node.data.label.toLowerCase().includes(term) ||
          (node.data.path && node.data.path.toLowerCase().includes(term));
        if (isMatch) {
          foundCount++;
          if (!firstMatchNode) firstMatchNode = node;
          updatedStyle = { ...updatedStyle, border: "3px solid yellow" };
        }
        return { ...node, style: updatedStyle };
      })
    );

    setTimeout(() => {
      if (foundCount > 0) {
        setMessage(`✅ Match found (${foundCount})`);
        if (firstMatchNode) {
          const { x, y } = firstMatchNode.position;
          setCenter(x, y, { zoom: 1.5, duration: 800 });
        }
      } else {
        setMessage("❌ No match found");
      }
    }, 100);
  };

  return (
    <div style={{ display: "flex", height: "100vh" }}>
      {/* LEFT PANEL */}
      <div
        style={{
          width: "30%",
          padding: "20px",
          borderRight: "2px solid #ddd",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <h1 className="text-2xl font-bold mb-2">JSON Tree Visualizer</h1>

        <textarea
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          style={{
            flex: "1",
            width: "100%",
            minHeight: "400px",
            border: "1px solid #ccc",
            borderRadius: "4px",
            padding: "10px",
            fontFamily: "monospace",
            resize: "vertical",
            marginBottom: "10px",
          }}
        />

        <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
          <button
            onClick={generateTree}
            style={{ background: "#2563eb", color: "#fff", padding: "6px 10px" }}
          >
            Generate Tree
          </button>
          <button
            onClick={handleClear}
            style={{ background: "#6b7280", color: "#fff", padding: "6px 10px" }}
          >
            Clear
          </button>
          <button
            onClick={handleDownload}
            style={{ background: "#0ea5e9", color: "#fff", padding: "6px 10px" }}
          >
            Download Tree
          </button>
        </div>

        <div style={{ display: "flex", gap: "8px", marginBottom: "5px" }}>
          <input
            type="text"
            placeholder="Search key/value/path..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              flex: "1",
              padding: "6px",
              border: "1px solid #ccc",
              borderRadius: "4px",
            }}
          />
          <button
            onClick={handleSearch}
            style={{ background: "#f59e0b", color: "#fff", padding: "6px 10px" }}
          >
            Search
          </button>
        </div>

        <div style={{ color: "green", fontSize: "14px" }}>{message}</div>
      </div>

      {/* RIGHT PANEL - ReactFlow */}
      <div
        id="reactflow-wrapper"
        style={{ flex: 1, height: "100%", background: "#000" }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
        >
          <MiniMap />
          <Controls />
          <Background />
        </ReactFlow>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ReactFlowProvider>
      <JsonTreeVisualizer />
    </ReactFlowProvider>
  );
}

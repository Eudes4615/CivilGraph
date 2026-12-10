import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  ClipboardList,
  Database,
  FlaskConical,
  Gauge,
  Layers3,
  Network,
  RefreshCw,
  Search,
  ShieldCheck,
  Wrench,
  X,
} from "lucide-react";

import {
  Background,
  Controls,
  MiniMap,
  MarkerType,
  ReactFlow,
  type Edge,
  type Node,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";
import "./App.css";

type View = "dashboard" | "graph" | "pathologies";
type GraphFilter = "all" | "pathologies" | "causes" | "methods" | "solutions";

type Health = {
  status: string;
  relate: string;
  namespace: string;
  node_count: number;
  relationship_count: number;
  read_only: boolean;
};

type GraphItem = {
  id: string;
  type: string;
  name: string;
  description?: string;
  category?: string;
};

type GraphEdge = {
  source: string;
  target: string;
  type: string;
};

type KnowledgeGraph = {
  node_count: number;
  relationship_count: number;
  nodes: GraphItem[];
  relationships: GraphEdge[];
};

type RelatedItem = {
  name: string;
  category?: string;
};

type Pathology = {
  name: string;
  description?: string;
  possible_causes: RelatedItem[];
  investigation_methods: RelatedItem[];
  possible_treatments: RelatedItem[];
};

type FlowData = {
  label: string;
  subtitle: string;
  kind: string;
};

type FlowNode = Node<FlowData>;

const TYPE_NAMES: Record<string, string> = {
  Project: "Projet",
  Module: "Module",
  Pathology: "Pathologie",
  Cause: "Cause possible",
  DiagnosticMethod: "Investigation",
  RepairSolution: "Solution envisageable",
};

const TYPE_COLORS: Record<string, { bg: string; border: string; text: string; size: number }> = {
  Project: { bg: "#1e3a8a", border: "#93c5fd", text: "#ffffff", size: 118 },
  Module: { bg: "#334155", border: "#cbd5e1", text: "#ffffff", size: 96 },
  Pathology: { bg: "#ef4444", border: "#fecaca", text: "#ffffff", size: 112 },
  Cause: { bg: "#f59e0b", border: "#fde68a", text: "#ffffff", size: 88 },
  DiagnosticMethod: { bg: "#10b981", border: "#a7f3d0", text: "#ffffff", size: 88 },
  RepairSolution: { bg: "#8b5cf6", border: "#ddd6fe", text: "#ffffff", size: 88 },
};


const RELATION_INFO: Record<
  string,
  { label: string; color: string; dashed?: boolean }
> = {
  HAS_MODULE: {
    label: "Projet → Module",
    color: "#94a3b8",
    dashed: true,
  },
  MAY_BE_ASSOCIATED_WITH: {
    label: "Pathologie → Cause possible",
    color: "#e8b84e",
  },
  CAN_BE_INVESTIGATED_BY: {
    label: "Pathologie → Méthode de diagnostic",
    color: "#3bb89d",
    dashed: true,
  },
  POSSIBLE_TREATMENT: {
    label: "Pathologie → Solution envisageable",
    color: "#a78bfa",
  },
};

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Erreur HTTP ${response.status} : ${message.slice(0, 250)}`);
  }
  return response.json() as Promise<T>;
}

function StatCard({
  label,
  value,
  note,
  icon: Icon,
  tone = "blue",
}: {
  label: string;
  value: string | number;
  note: string;
  icon: typeof Database;
  tone?: string;
}) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={19} /></div>
      <div className="stat-copy">
        <span className="stat-label">{label}</span>
        <strong>{value}</strong>
        <span className="stat-note">{note}</span>
      </div>
    </article>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

function App() {
  const [view, setView] = useState<View>("dashboard");
  const [health, setHealth] = useState<Health | null>(null);
  const [graph, setGraph] = useState<KnowledgeGraph | null>(null);
  const [pathologies, setPathologies] = useState<Pathology[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [selectedPathology, setSelectedPathology] = useState("");
  const [selectedNode, setSelectedNode] = useState<GraphItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [healthData, graphData, pathologyData] = await Promise.all([
        getJson<Health>("/api/health"),
        getJson<KnowledgeGraph>("/api/knowledge/graph"),
        getJson<Pathology[]>("/api/pathologies"),
      ]);

      setHealth(healthData);
      setGraph(graphData);
      setPathologies(pathologyData);
      setUpdatedAt(new Date());

      setSelectedPathology((current) => pathologyData.some((item) => item.name === current) ? current : "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de charger les données.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const navigate = (next: View) => {
    setView(next);
    setSelectedNode(null);
  };

  const currentPathology =
    pathologies.find((item) => item.name === selectedPathology) ?? null;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Network size={23} strokeWidth={2.2} /></div>
          <div>
            <div className="brand-name">CivilGraph</div>
            <div className="brand-caption">KNOWLEDGE PLATFORM</div>
          </div>
        </div>

        <div className="workspace-label">ESPACE DE TRAVAIL</div>

        <nav className="main-nav">
          <button
            className={view === "dashboard" ? "nav-item active" : "nav-item"}
            onClick={() => navigate("dashboard")}
          >
            <Gauge size={18} /><span>Vue d'ensemble</span>
          </button>
          <button
            className={view === "graph" ? "nav-item active" : "nav-item"}
            onClick={() => navigate("graph")}
          >
            <Network size={18} /><span>Graphe de connaissances</span>
            <span className="nav-count">01</span>
          </button>
          <button
            className={view === "pathologies" ? "nav-item active" : "nav-item"}
            onClick={() => navigate("pathologies")}
          >
            <ClipboardList size={18} /><span>Pathologies</span>
          </button>
        </nav>

        <div className="sidebar-divider" />
        <div className="workspace-label">DONNÉES</div>

        <div className="sidebar-info">
          <div className="sidebar-info-icon"><Database size={16} /></div>
          <div>
            <strong>Base Relate</strong>
            <span>Namespace · neo4j</span>
          </div>
          <span className={health?.relate === "connected" ? "tiny-dot online" : "tiny-dot"} />
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-bottom-mark"><ShieldCheck size={16} /></div>
          <div>
            <strong>Mode lecture seule</strong>
            <span>Base protégée</span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>WORKSPACE</span><ChevronRight size={14} />
            <strong>
              {view === "dashboard"
                ? "Vue d'ensemble"
                : view === "graph"
                  ? "Graphe de connaissances"
                  : "Pathologies"}
            </strong>
          </div>

          <div className="topbar-actions">
            <div className={health?.relate === "connected" ? "connection-pill connected" : "connection-pill"}>
              <span className="connection-dot" />
              {health?.relate === "connected" ? "Relate connecté" : "Relate indisponible"}
            </div>
            <button
              className="icon-button"
              aria-label="Actualiser les données"
              onClick={() => void loadData()}
              disabled={loading}
            >
              <RefreshCw size={17} className={loading ? "spinning" : ""} />
            </button>
            <div className="avatar">CG</div>
          </div>
        </header>

        <div className="page-content">
          {error && (
            <div className="error-banner">
              <CircleAlert size={18} />
              <div>
                <strong>Connexion aux données impossible</strong>
                <span>{error}</span>
              </div>
              <button onClick={() => void loadData()}><RefreshCw size={16} /> Réessayer</button>
            </div>
          )}

          {loading && !graph ? (
            <div className="loading-panel">
              <div className="loader" />
              <strong>Connexion à la base de connaissances</strong>
              <span>Chargement des données CivilGraph…</span>
            </div>
          ) : (
            <>
              {view === "dashboard" && (
                <Dashboard
                  health={health}
                  graph={graph}
                  pathologies={pathologies}
                  updatedAt={updatedAt}
                  onNavigate={navigate}
                  onSelectPathology={(name) => {
                    setSelectedPathology(name);
                    setView("pathologies");
                  }}
                />
              )}

              {view === "graph" && (
                <GraphExplorer
                  graph={graph}
                  pathologies={pathologies}
                  selectedNode={selectedNode}
                  onSelectNode={setSelectedNode}
                />
              )}

              {view === "pathologies" && (
                <PathologiesPage
                  pathologies={pathologies}
                  selected={currentPathology}
                  onSelect={setSelectedPathology}
                />
              )}
            </>
          )}

          <footer className="page-footer">
            <span>CIVILGRAPH <span className="footer-separator">/</span> KNOWLEDGE SYSTEM</span>
            <span>Prototype de recherche · Données issues de Relate</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

function Dashboard({
  health,
  graph,
  pathologies,
  updatedAt,
  onNavigate,
  onSelectPathology,
}: {
  health: Health | null;
  graph: KnowledgeGraph | null;
  pathologies: Pathology[];
  updatedAt: Date | null;
  onNavigate: (view: View) => void;
  onSelectPathology: (name: string) => void;
}) {
  return (
    <>
      <section className="hero-panel">
        <div className="hero-orbit orbit-one" />
        <div className="hero-orbit orbit-two" />
        <div className="hero-content">
          <div className="hero-kicker"><span /> SYSTÈME DE CONNAISSANCES DU GÉNIE CIVIL</div>
          <h1>Comprendre les pathologies.<br /><em>Relier les connaissances.</em></h1>
          <p>
            Explorez les relations entre désordres, causes possibles,
            méthodes d'investigation et solutions envisageables.
          </p>
          <button className="hero-button" onClick={() => onNavigate("graph")}>
            Explorer le graphe <ArrowRight size={17} />
          </button>
        </div>
        <div className="hero-visual">
          <div className="visual-ring ring-a" />
          <div className="visual-ring ring-b" />
          <div className="visual-core"><Network size={38} /></div>
          <div className="visual-node node-a"><Activity size={17} /></div>
          <div className="visual-node node-b"><FlaskConical size={17} /></div>
          <div className="visual-node node-c"><Wrench size={17} /></div>
          <div className="visual-node node-d"><Layers3 size={17} /></div>
          <div className="visual-line line-a" />
          <div className="visual-line line-b" />
          <div className="visual-line line-c" />
        </div>
        <div className="hero-index">01 <span>/</span> KNOWLEDGE</div>
      </section>

      <div className="section-intro">
        <div>
          <div className="eyebrow">VOTRE BASE DE CONNAISSANCES</div>
          <h2>Vue générale</h2>
        </div>
        <div className="updated-label">
          <span className="tiny-dot online" />
          {updatedAt
            ? `Actualisé à ${updatedAt.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`
            : "En attente des données"}
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Nœuds du graphe"
          value={health?.node_count ?? "—"}
          note="Entités enregistrées"
          icon={Database}
          tone="blue"
        />
        <StatCard
          label="Relations"
          value={health?.relationship_count ?? "—"}
          note="Liens de connaissance"
          icon={Network}
          tone="violet"
        />
        <StatCard
          label="Pathologies"
          value={pathologies.length || "—"}
          note="Désordres répertoriés"
          icon={Activity}
          tone="orange"
        />
        <StatCard
          label="Modules"
          value={graph?.nodes.filter((item) => item.type === "Module").length ?? "—"}
          note="Composants du projet"
          icon={Layers3}
          tone="green"
        />
      </div>

      <div className="dashboard-grid">
        <section className="content-card pathology-overview">
          <div className="card-heading">
            <div>
              <div className="eyebrow">CATALOGUE TECHNIQUE</div>
              <h3>Pathologies répertoriées</h3>
            </div>
            <button className="text-action" onClick={() => onNavigate("pathologies")}>
              Tout afficher <ArrowUpRight size={15} />
            </button>
          </div>

          <div className="pathology-list">
            {pathologies.map((item, index) => (
              <button
                className="pathology-row"
                key={item.name}
                onClick={() => onSelectPathology(item.name)}
              >
                <div className={`pathology-symbol symbol-${index}`}>
                  {index === 0 ? <ShieldCheck size={19} /> : index === 1 ? <Activity size={19} /> : <CircleAlert size={19} />}
                </div>
                <div className="pathology-row-copy">
                  <strong>{item.name}</strong>
                  <span>{item.description || "Description non renseignée"}</span>
                </div>
                <div className="pathology-row-meta">
                  <span>{item.possible_causes.length} cause(s) possible(s)</span>
                  <ChevronRight size={17} />
                </div>
              </button>
            ))}
            {pathologies.length === 0 && <p className="empty-message">Aucune pathologie disponible.</p>}
          </div>
        </section>

        <section className="content-card system-card">
          <div className="card-heading">
            <div>
              <div className="eyebrow">ÉTAT DU SYSTÈME</div>
              <h3>Infrastructure</h3>
            </div>
            <div className="system-icon"><Activity size={18} /></div>
          </div>

          <div className="system-status">
            <span className="status-pulse" />
            <div>
              <strong>{health?.relate === "connected" ? "Connexion établie" : "Connexion indisponible"}</strong>
              <span>Base de connaissances Relate</span>
            </div>
            <span className={health?.relate === "connected" ? "status-tag good" : "status-tag bad"}>
              {health?.relate === "connected" ? "OPÉRATIONNEL" : "HORS LIGNE"}
            </span>
          </div>

          <div className="system-detail">
            <span>Namespace</span><strong>{health?.namespace ?? "—"}</strong>
          </div>
          <div className="system-detail">
            <span>Stockage</span><strong>Relate</strong>
          </div>
          <div className="system-detail">
            <span>Accès aux données</span><strong><ShieldCheck size={14} /> Lecture seule</strong>
          </div>

          <div className="system-note">
            <CheckCircle2 size={16} />
            <span>Les données affichées proviennent de la base connectée.</span>
          </div>
        </section>
      </div>

      <div className="next-step-banner">
        <div className="next-step-icon"><Network size={19} /></div>
        <div>
          <strong>Explorer les connexions entre les connaissances</strong>
          <span>Visualisez les chemins qui relient une pathologie à ses causes, investigations et traitements possibles.</span>
        </div>
        <button onClick={() => onNavigate("graph")}>Ouvrir l'explorateur <ArrowRight size={16} /></button>
      </div>
    </>
  );
}

function GraphExplorer({
  graph,
  pathologies,
  selectedNode,
  onSelectNode,
}: {
  graph: KnowledgeGraph | null;
  pathologies: Pathology[];
  selectedNode: GraphItem | null;
  onSelectNode: (node: GraphItem | null) => void;
}) {
  // Vue initiale volontairement ciblée : le graphe complet reste accessible
  // via « Tout le graphe », mais cette vue évite un nuage illisible au premier écran.
  const [filter, setFilter] = useState<GraphFilter>("causes");
  const [search, setSearch] = useState("");

   const connectedIds = useMemo(() => {
    if (!selectedNode || !graph) return null;
    const ids = new Set<string>([selectedNode.id]);
    for (const rel of graph.relationships) {
      if (rel.source === selectedNode.id) ids.add(rel.target);
      if (rel.target === selectedNode.id) ids.add(rel.source);
    }
    return ids;
  }, [selectedNode, graph]);

  const flow = useMemo(() => {
    if (!graph) return { nodes: [] as FlowNode[], edges: [] as Edge[] };

    const allowedTypes: Record<GraphFilter, string[]> = {
      all: Object.keys(TYPE_NAMES),
      pathologies: ["Pathology"],
      causes: ["Pathology", "Cause"],
      methods: ["Pathology", "DiagnosticMethod"],
      solutions: ["Pathology", "RepairSolution"],
    };

    const candidates = graph.nodes.filter((item) =>
      allowedTypes[filter].includes(item.type)
    );

    const term = search.trim().toLocaleLowerCase("fr");
    const matched = term
      ? candidates.filter((item) =>
          `${item.name} ${item.type} ${item.description ?? ""} ${item.category ?? ""}`
            .toLocaleLowerCase("fr")
            .includes(term)
        )
      : candidates;

    const visibleIds = new Set(matched.map((item) => item.id));

    const degree: Record<string, number> = {};
    for (const rel of graph.relationships) {
      degree[rel.source] = (degree[rel.source] ?? 0) + 1;
      degree[rel.target] = (degree[rel.target] ?? 0) + 1;
    }

    const groups: Record<string, GraphItem[]> = {};
    for (const item of matched) {
      if (!groups[item.type]) groups[item.type] = [];
      groups[item.type].push(item);
    }

    const columnIndex: Record<string, number> = {
      Project: 0,
      Module: 1,
      Pathology: 2,
      Cause: 3,
      DiagnosticMethod: 4,
      RepairSolution: 5,
    };

    const compactTypes = allowedTypes[filter];
    const useCompactLayout = filter !== "all";

    const nodes: FlowNode[] = matched.map((item) => {
      const style = TYPE_COLORS[item.type] ?? TYPE_COLORS.Module;
      const group = groups[item.type] ?? [];
      const idx = group.findIndex((entry) => entry.id === item.id);

      // Les vues ciblées utilisent une grille de trois colonnes par type :
      // elle évite l’empilement de 12 cartes dans une seule colonne.
      const typePosition = compactTypes.indexOf(item.type);
      const x = useCompactLayout
        ? 70 + typePosition * 620 + (idx % 3) * 185 + (Math.floor(idx / 3) % 2) * 34
        : 80 + (columnIndex[item.type] ?? 3) * 270;
      const y = useCompactLayout
        ? 70 + Math.floor(idx / 3) * 150 + ((idx * 17) % 3) * 8
        : 70 + idx * 112;

      const bonusSize = Math.min((degree[item.id] ?? 1) * 3, 26);
      const diameter = style.size + bonusSize;

      const isDimmed = connectedIds !== null && !connectedIds.has(item.id);
      const isSelected = selectedNode?.id === item.id;

      return {
        id: item.id,
        position: { x, y },
        data: {
          label: item.name,
          subtitle: TYPE_NAMES[item.type] ?? item.type,
          kind: item.type,
        },
        style: {
          width: useCompactLayout ? 154 : diameter,
          height: useCompactLayout ? 54 : diameter,
          borderRadius: useCompactLayout ? "10px" : "50%",
          border: isSelected ? "2px solid #1d4ed8" : `1px solid ${style.border}`,
          borderLeft: useCompactLayout ? `5px solid ${style.bg}` : undefined,
          background: useCompactLayout ? "#ffffff" : style.bg,
          color: useCompactLayout ? "#1f3552" : style.text,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: useCompactLayout ? "8px 10px" : "10px",
          fontSize: useCompactLayout ? 10 : diameter > 105 ? 11 : 10,
          fontWeight: 700,
          lineHeight: 1.2,
          opacity: isDimmed ? 0.2 : 1,
          boxShadow: isSelected
            ? "0 0 0 8px rgba(53, 116, 215, 0.25), 0 12px 28px rgba(16, 29, 49, 0.35)"
            : useCompactLayout
              ? "0 5px 14px rgba(16, 29, 49, 0.12)"
              : "0 8px 20px rgba(16, 29, 49, 0.16)",
          transition: "opacity 0.2s ease, box-shadow 0.2s ease",
        },
      };
    });

    const edges: Edge[] = graph.relationships
  .filter((edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target))
  .map((edge, index) => {
    const relation = RELATION_INFO[edge.type] ?? {
      label: edge.type,
      color: "#94a3b8",
    };

    const isHighlighted =
      selectedNode !== null &&
      (edge.source === selectedNode.id || edge.target === selectedNode.id);

    const isDimmed = selectedNode !== null && !isHighlighted;

    return {
      id: `edge-${index}`,
      source: edge.source,
      target: edge.target,
      type: "default",
      animated: isHighlighted,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: isHighlighted ? "#2563eb" : relation.color,
      },
      style: {
        stroke: isHighlighted ? "#2563eb" : relation.color,
        strokeWidth: isHighlighted ? 2.6 : 1.8,
        strokeDasharray: relation.dashed ? "6 5" : undefined,
        opacity: isDimmed ? 0.15 : 0.9,
      },
    };
  });

    return { nodes, edges };
  }, [graph, filter, search, selectedNode, connectedIds]);


  const selectedPathologyData =
    selectedNode?.type === "Pathology"
      ? pathologies.find((item) => item.name === selectedNode.name)
      : null;

  const filters: { value: GraphFilter; label: string }[] = [
    { value: "all", label: "Tout le graphe" },
    { value: "pathologies", label: "Pathologies" },
    { value: "causes", label: "Causes" },
    { value: "methods", label: "Investigations" },
    { value: "solutions", label: "Solutions" },
  ];

  return (
    <>
      <SectionHeading
        eyebrow="EXPLORATION DES CONNAISSANCES"
        title="Graphe de connaissances"
        description="Explorez une projection vivante de votre base Relate : sélectionnez une entité, suivez ses liens et inspectez ses propriétés."
        action={<span className="data-badge"><span className="tiny-dot online" /> Données en direct</span>}
      />

      <div className="graph-querybar">
        <span className="query-engine">relate · lecture seule</span>
        <code>MATCH (p:Pathology)-[r]-(x) RETURN p, r, x</code>
        <span className="query-status"><span className="tiny-dot online" /> projection active</span>
      </div>

      <div className="graph-toolbar">
        <div className="graph-filters">
          {filters.map((item) => (
            <button
              key={item.value}
              className={filter === item.value ? "filter-button selected" : "filter-button"}
              onClick={() => { onSelectNode(null); setFilter(item.value); }}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="graph-summary" aria-live="polite">
          <span><strong>{flow.nodes.length}</strong> entités</span>
          <span><strong>{flow.edges.length}</strong> relations</span>
        </div>
        <label className="graph-search">
          <Search size={16} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher une entité…"
          />
          {search && <button type="button" onClick={() => setSearch("")} aria-label="Effacer"><X size={14} /></button>}
        </label>
      </div>

      <div className="graph-workspace">
        <div className="graph-canvas">
          {flow.nodes.length > 0 ? (
            <ReactFlow
              nodes={flow.nodes}
              edges={flow.edges}
              fitView
              fitViewOptions={{ padding: 0.15 }}
              minZoom={0.2}
              maxZoom={1.6}
              nodesDraggable={false}
              nodesConnectable={false}
              elementsSelectable
              onNodeClick={(_, node) => {
                const original = graph?.nodes.find((item) => item.id === node.id) ?? null;
                onSelectNode(original);
              }}
              onPaneClick={() => onSelectNode(null)}
            >
              <Background color="#dce4ef" gap={20} size={1} />
              <Controls />
              <MiniMap
                pannable
                zoomable
                nodeColor={(node) => TYPE_COLORS[String(node.data.kind)]?.border ?? "#94a3b8"}
              />
            </ReactFlow>
          ) : (
            <div className="graph-empty">
              <Search size={25} />
              <strong>Aucune entité correspondante</strong>
              <span>Essayez un autre terme de recherche.</span>
            </div>
          )}
        </div>

        <aside className="graph-inspector">
          <div className="inspector-top">
            <div className="eyebrow">INSPECTEUR</div>
            <button className="plain-icon" onClick={() => onSelectNode(null)} aria-label="Fermer l'inspecteur"><X size={16} /></button>
          </div>

          {selectedNode ? (
            <>
              <span className="inspector-type" style={{
                color: TYPE_COLORS[selectedNode.type]?.text,
                background: TYPE_COLORS[selectedNode.type]?.bg,
              }}>
                {TYPE_NAMES[selectedNode.type] ?? selectedNode.type}
              </span>
              <h3>{selectedNode.name}</h3>
              {selectedNode.description && <p className="inspector-description">{selectedNode.description}</p>}
              {selectedNode.category && <div className="detail-chip">{selectedNode.category}</div>}

              {selectedPathologyData && (
                <div className="inspector-sections">
                  <RelatedList title="Causes possibles" items={selectedPathologyData.possible_causes} empty="Aucune relation enregistrée." />
                  <RelatedList title="Méthodes d'investigation" items={selectedPathologyData.investigation_methods} empty="Aucune méthode enregistrée." />
                  <RelatedList title="Solutions envisageables" items={selectedPathologyData.possible_treatments} empty="Aucune solution enregistrée." />
                </div>
              )}
              <div className="inspector-note">
                <CircleAlert size={15} />
                <span>Une relation du graphe représente une association de connaissance, pas une confirmation technique.</span>
              </div>
            </>
          ) : (
            <div className="inspector-empty">
              <div className="inspector-empty-icon"><Network size={22} /></div>
              <strong>Sélectionnez une entité</strong>
              <span>Cliquez sur un nœud du graphe pour consulter ses informations et ses connexions.</span>
            </div>
          )}

          <div className="inspector-footer">
            <span>{flow.nodes.length} entités affichées</span>
            <span>{flow.edges.length} relations visibles</span>
          </div>
        </aside>
      </div>

      <div className="graph-legend">
  <strong>Types de nœuds :</strong>

  {Object.entries(TYPE_NAMES)
    .filter(([key]) => key !== "Project" && key !== "Module")
    .map(([key, value]) => (
      <span key={key}>
        <i style={{ background: TYPE_COLORS[key]?.border }} />
        {value}
      </span>
    ))}

  <strong>Types de relations :</strong>

  {Object.entries(RELATION_INFO).map(([key, info]) => (
    <span key={key}>
      <i style={{ background: info.color }} />
      {info.label}
    </span>
  ))}
</div>
    </>
  );
}

function RelatedList({
  title,
  items,
  empty,
}: {
  title: string;
  items: RelatedItem[];
  empty: string;
}) {
  return (
    <div className="related-list">
      <strong>{title}</strong>
      {items.length > 0 ? (
        items.map((item) => (
          <div className="related-item" key={item.name}>
            <span className="related-bullet" />
            <span>{item.name}</span>
            {item.category && <small>{item.category}</small>}
          </div>
        ))
      ) : (
        <span className="related-empty">{empty}</span>
      )}
    </div>
  );
}

function PathologiesPage({
  pathologies,
  selected,
  onSelect,
}: {
  pathologies: Pathology[];
  selected: Pathology | null;
  onSelect: (name: string) => void;
}) {
  return (
    <>
      <SectionHeading
        eyebrow="CATALOGUE DES DÉSORDRES"
        title="Pathologies du bâti"
        description="Consultez les pathologies documentées et les connaissances qui leur sont associées."
        action={<span className="data-badge">{pathologies.length} pathologies</span>}
      />

      <div className="pathologies-layout">
        <div className="pathology-cards">
          {pathologies.map((item, index) => (
            <button
              key={item.name}
              className={selected?.name === item.name ? "pathology-card selected" : "pathology-card"}
              onClick={() => onSelect(item.name)}
            >
              <div className={`pathology-symbol symbol-${index}`}>
                {index === 0 ? <ShieldCheck size={20} /> : index === 1 ? <Activity size={20} /> : <CircleAlert size={20} />}
              </div>
              <div className="pathology-card-main">
                <div className="eyebrow">PATHOLOGIE · 0{index + 1}</div>
                <h3>{item.name}</h3>
                <p>{item.description || "Aucune description disponible."}</p>
                <div className="pathology-counts">
                  <span>{item.possible_causes.length} cause(s)</span>
                  <span>{item.investigation_methods.length} méthode(s)</span>
                  <span>{item.possible_treatments.length} solution(s)</span>
                </div>
              </div>
              <ChevronRight size={18} className="card-chevron" />
            </button>
          ))}
          {pathologies.length === 0 && <div className="content-card">Aucune pathologie disponible.</div>}
        </div>

        <div className="content-card pathology-detail">
          {selected ? (
            <>
              <div className="detail-header">
                <div>
                  <div className="eyebrow">FICHE DE CONNAISSANCE</div>
                  <h2>{selected.name}</h2>
                </div>
                <div className="detail-symbol"><Activity size={21} /></div>
              </div>

              <div className="detail-description">
                <span>DESCRIPTION</span>
                <p>{selected.description || "Description non renseignée dans la base."}</p>
              </div>

              <RelatedList title="Causes possibles" items={selected.possible_causes} empty="Aucune cause associée dans le graphe." />
              <RelatedList title="Méthodes d'investigation" items={selected.investigation_methods} empty="Aucune méthode associée dans le graphe." />
              <RelatedList title="Solutions envisageables" items={selected.possible_treatments} empty="Aucune solution associée dans le graphe." />

              <div className="scientific-warning">
                <CircleAlert size={17} />
                <div>
                  <strong>Précaution d'interprétation</strong>
                  <p>
                    Ces relations représentent des associations préliminaires.
                    Elles ne prouvent ni la cause du désordre ni l'adéquation
                    d'une réparation à un cas particulier. Une investigation
                    technique reste nécessaire.
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="detail-placeholder">
              <BookOpen size={26} />
              <strong>Choisissez une pathologie</strong>
              <span>Sa fiche de connaissance apparaîtra ici.</span>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default App;

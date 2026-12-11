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
  SlidersHorizontal,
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
import { computeHybridLayout, expandSearchContext, findDirectedPath } from "./features/graph/graphAlgorithms";
import MultiCriteriaEvaluation from "./features/multicriteria/MultiCriteriaEvaluation";

import "./App.css";
import "./neural-theme.css";

type View = "dashboard" | "graph" | "pathologies" | "multicriteria";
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
  direction?: string;
  weight?: number;
  unit?: string;
  url?: string;
  title?: string;
  organization?: string;
  publication_date?: string;
  repair_evidence_status?: string;
};

type GraphEdge = {
  source: string;
  target: string;
  type: string;
  score?: number;
  scope?: string;
  limitation?: string;
  evidence_title?: string;
  evidence_organization?: string;
  evidence_url?: string;
  evidence_source?: string;
  evidence_status?: string;
};

type KnowledgeGraph = {
  node_count: number;
  relationship_count: number;
  nodes: GraphItem[];
  relationships: GraphEdge[];
  truncated?: { nodes: boolean; relationships: boolean };
  limits?: { nodes: number; relationships: number };
};

type RelatedItem = {
  name: string;
  category?: string;
  scope?: string;
  limitation?: string;
  evidence_title?: string;
  evidence_organization?: string;
  evidence_url?: string;
  evidence_source?: string;
  evidence_status?: string;
};

type Pathology = {
  name: string;
  description?: string;
  possible_causes: RelatedItem[];
  investigation_methods: RelatedItem[];
  possible_treatments: RelatedItem[];
  repair_evidence_status?: string;
};

type FlowData = {
  label: string;
  subtitle: string;
  kind: string;
};

type FlowNode = Node<FlowData>;

const TYPE_NAMES: Record<string, string> = {
  Project: "Projet",
  Dataset: "Jeu de données",
  Module: "Module",
  Pathology: "Pathologie",
  Cause: "Cause possible",
  DiagnosticMethod: "Investigation",
  RepairSolution: "Solution envisageable",
  Criterion: "Critère d’évaluation",
  EvidenceSource: "Source technique",
};

const TYPE_COLORS: Record<string, { bg: string; border: string; text: string; size: number }> = {
  Project: { bg: "#1e3a8a", border: "#93c5fd", text: "#ffffff", size: 118 },
  Dataset: { bg: "#475569", border: "#cbd5e1", text: "#ffffff", size: 96 },
  Module: { bg: "#334155", border: "#cbd5e1", text: "#ffffff", size: 96 },
  Pathology: { bg: "#ef4444", border: "#fecaca", text: "#ffffff", size: 112 },
  Cause: { bg: "#f59e0b", border: "#fde68a", text: "#ffffff", size: 88 },
  DiagnosticMethod: { bg: "#10b981", border: "#a7f3d0", text: "#ffffff", size: 88 },
  RepairSolution: { bg: "#8b5cf6", border: "#ddd6fe", text: "#ffffff", size: 88 },
  Criterion: { bg: "#0f766e", border: "#99f6e4", text: "#ffffff", size: 92 },
  EvidenceSource: { bg: "#2563eb", border: "#bfdbfe", text: "#ffffff", size: 96 },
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
  HAS_DATASET: { label: "Projet → Jeu de démonstration", color: "#94a3b8", dashed: true },
  USES_CRITERION: { label: "Module → Critère", color: "#2dd4bf", dashed: true },
  RATED_ON: { label: "Solution → Note illustrative → Critère", color: "#0f766e" },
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
    label: "Pathologie → Réparation documentée (contexte limité)",
    color: "#a78bfa",
  },
  DOCUMENTED_BY: {
    label: "Solution → Source technique",
    color: "#60a5fa",
    dashed: true,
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
          <button
            className={view === "multicriteria" ? "nav-item active" : "nav-item"}
            onClick={() => navigate("multicriteria")}
          >
            <SlidersHorizontal size={18} /><span>Évaluation multicritère</span>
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
                  : view === "pathologies"
                    ? "Pathologies"
                    : "Évaluation multicritère"}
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

              {view === "multicriteria" && (
                <MultiCriteriaEvaluation graph={graph} pathologies={pathologies} />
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
  const [filter, setFilter] = useState<GraphFilter>("all");
  const [search, setSearch] = useState("");
  const [pathStart, setPathStart] = useState("");
  const [pathEnd, setPathEnd] = useState("");
  const [activePath, setActivePath] = useState<string[]>([]);
  const [pathMessage, setPathMessage] = useState("");

  const visibleGraph = useMemo(() => {
    if (!graph) return { nodes: [] as GraphItem[], edges: [] as GraphEdge[] };
    const allowedByFilter: Record<GraphFilter, string[]> = { all: Object.keys(TYPE_NAMES), pathologies: ["Pathology"], causes: ["Pathology", "Cause"], methods: ["Pathology", "DiagnosticMethod"], solutions: ["Pathology", "RepairSolution", "EvidenceSource"] };
    const allowed = new Set(allowedByFilter[filter]);
    const candidates = graph.nodes.filter((node) => allowed.has(node.type));
    const term = search.trim().toLocaleLowerCase("fr");
    const matched = term
      ? candidates.filter((node) =>
          `${node.name} ${node.type} ${node.description ?? ""} ${node.category ?? ""}`
            .toLocaleLowerCase("fr").includes(term))
      : candidates;
    const matchedIds = new Set(matched.map((node) => node.id));
    // Search results keep a stable one-hop context without recursively flooding the canvas.
    const nodes = term
      ? expandSearchContext(graph.nodes, graph.relationships, matchedIds)
      : matched;
    const nodeIds = new Set(nodes.map((node) => node.id));
    const edges = graph.relationships.filter((edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target));
    return { nodes, edges };
  }, [graph, filter, search]);

  const positions = useMemo(
    () => computeHybridLayout(visibleGraph.nodes, visibleGraph.edges),
    [visibleGraph],
  );

  const pathIds = useMemo(() => new Set(activePath), [activePath]);
  const flowNodes = useMemo<FlowNode[]>(() => visibleGraph.nodes.map((item) => {
    const color = TYPE_COLORS[item.type] ?? TYPE_COLORS.Module;
    const position = positions.get(item.id) ?? { x: 0, y: 0 };
    const isSelected = selectedNode?.id === item.id;
    const isPath = pathIds.has(item.id);
    const isDimmed = activePath.length > 0
      ? !isPath
      : selectedNode !== null && !isSelected && !visibleGraph.edges.some((edge) =>
          (edge.source === selectedNode.id && edge.target === item.id) ||
          (edge.target === selectedNode.id && edge.source === item.id));
    return {
      id: item.id,
      position,
      data: { label: `${TYPE_NAMES[item.type] ?? item.type}\n${item.name}`, subtitle: TYPE_NAMES[item.type] ?? item.type, kind: item.type },
      style: {
        width: 184,
        minHeight: 76,
        borderRadius: 15,
        border: isSelected ? "1px solid #8be9ff" : `1px solid ${color.border}`,
        background: `linear-gradient(145deg, ${color.bg}, #101a2d)`,
        color: "#f3f7ff",
        padding: "12px 14px",
        display: "flex",
        justifyContent: "center",
        boxShadow: isSelected || isPath
          ? `0 0 0 2px ${color.border}55, 0 0 28px ${color.border}65`
          : `0 8px 28px #02081799, 0 0 18px ${color.border}18`,
        opacity: isDimmed ? 0.16 : 1,
        transition: "opacity .2s ease, box-shadow .2s ease",
        fontSize: 12,
        fontWeight: 700,
      },
    };
  }), [visibleGraph, positions, selectedNode, pathIds, activePath.length]);

  const flowEdges = useMemo<Edge[]>(() => visibleGraph.edges.map((edge, index) => {
    const relation = RELATION_INFO[edge.type] ?? { label: edge.type, color: "#7890ae" };
    const onPath = activePath.length > 1 &&
      activePath.some((id, pathIndex) => pathIndex < activePath.length - 1 &&
        (id === edge.source && activePath[pathIndex + 1] === edge.target));
    const connected = selectedNode && (edge.source === selectedNode.id || edge.target === selectedNode.id);
    return {
      id: `${edge.source}-${edge.type}-${edge.target}-${index}`,
      source: edge.source,
      target: edge.target,
      type: "default",
      animated: Boolean(onPath || connected),
      markerEnd: { type: MarkerType.ArrowClosed, color: onPath ? "#7cecff" : connected ? "#c2d7f4" : relation.color },
      style: {
        stroke: onPath ? "#7cecff" : relation.color,
        strokeWidth: onPath ? 3.4 : connected ? 2.2 : 1.35,
        opacity: activePath.length ? (onPath ? 1 : 0.08) : selectedNode ? (connected ? 0.95 : 0.12) : 0.62,
        filter: onPath ? "drop-shadow(0 0 5px #65dfff)" : undefined,
      },
    };
  }), [visibleGraph.edges, activePath, selectedNode]);

  const selectedPathologyData = selectedNode?.type === "Pathology"
    ? pathologies.find((item) => item.name === selectedNode.name)
    : null;

  const findPath = () => {
    if (!graph || !pathStart || !pathEnd || pathStart === pathEnd) return;
    setPathMessage("");
    // Traverse only existing directed relationships: source -> target.
    const result = findDirectedPath(pathStart, pathEnd, graph.relationships);
    if (!result) {
      setActivePath([]);
      setPathMessage("Aucun chemin orienté n'existe entre ces deux entités dans les relations actuellement enregistrées.");
      return;
    }
    setFilter("all");
    setSearch("");
    setActivePath(result);
    const first = graph.nodes.find((node) => node.id === pathStart) ?? null;
    onSelectNode(first);
  };

  const activePathDescription = useMemo(() => {
    if (!graph || activePath.length === 0) return "";
    return activePath.map((id, index) => {
      const nodeName = graph.nodes.find((node) => node.id === id)?.name ?? id;
      if (index === activePath.length - 1) return nodeName;
      const nextId = activePath[index + 1];
      const edge = graph.relationships.find((item) => item.source === id && item.target === nextId);
      const relation = edge ? (RELATION_INFO[edge.type]?.label ?? edge.type) : "relation";
      const nextName = graph.nodes.find((node) => node.id === nextId)?.name ?? nextId;
      return `${nodeName} —[${relation}]→ ${nextName}`;
    }).join(" · ");
  }, [graph, activePath]);

  const filters: { value: GraphFilter; label: string }[] = [
    { value: "all", label: "Tout le réseau" },
    { value: "pathologies", label: "Pathologies" },
    { value: "causes", label: "Causes" },
    { value: "methods", label: "Investigations" },
    { value: "solutions", label: "Solutions" },
  ];

  return (
    <>
      <SectionHeading
        eyebrow="CIVILGRAPH / NEURAL EXPLORER"
        title="Knowledge Universe"
        description="Explorez les communautés de connaissances et suivez les connexions qui relient les pathologies, leurs causes possibles, les investigations et les solutions."
        action={<span className="data-badge"><span className="tiny-dot online" /> Relate · lecture seule</span>}
      />

      {(graph?.truncated?.nodes || graph?.truncated?.relationships) && (
        <div className="graph-truncation" role="status">
          <CircleAlert size={16} />
          <span>
            Projection partielle : {graph.truncated.nodes ? `plus de ${graph.limits?.nodes ?? 500} nœuds` : ""}
            {graph.truncated.nodes && graph.truncated.relationships ? " et " : ""}
            {graph.truncated.relationships ? `plus de ${graph.limits?.relationships ?? 1000} relations` : ""}
            sont présents dans la base. Les éléments au-delà du plafond ne sont pas affichés.
          </span>
        </div>
      )}
      <div className="neural-toolbar">
        <div className="neural-filter-row">
          {filters.map((item) => (
            <button key={item.value} className={filter === item.value ? "neural-filter active" : "neural-filter"}
              onClick={() => { setFilter(item.value); setActivePath([]); setPathMessage(""); onSelectNode(null); }}>
              {item.label}
            </button>
          ))}
        </div>
        <label className="neural-search">
          <Search size={16} />
          <input value={search} onChange={(event) => { setSearch(event.target.value); setActivePath([]); setPathMessage(""); }}
            placeholder="Rechercher dans les connaissances…" />
          {search && <button type="button" onClick={() => setSearch("")} aria-label="Effacer"><X size={14} /></button>}
        </label>
      </div>

      <div className="path-explorer-bar">
        <div className="path-explorer-title"><Network size={16} /><span>PATH EXPLORER</span><small>Chemin le plus court dans les relations existantes</small></div>
        <select aria-label="Entité de départ" value={pathStart} onChange={(event) => setPathStart(event.target.value)}>
          <option value="">Point de départ</option>
          {(graph?.nodes ?? []).map((node) => <option key={node.id} value={node.id}>{node.name}</option>)}
        </select>
        <ArrowRight size={16} />
        <select aria-label="Entité d'arrivée" value={pathEnd} onChange={(event) => setPathEnd(event.target.value)}>
          <option value="">Destination</option>
          {(graph?.nodes ?? []).map((node) => <option key={node.id} value={node.id}>{node.name}</option>)}
        </select>
        <button className="path-run" onClick={findPath} disabled={!pathStart || !pathEnd || pathStart === pathEnd}>Tracer le chemin</button>
        {activePath.length > 0 && <button className="path-clear" onClick={() => { setActivePath([]); setPathMessage(""); }}>Effacer</button>}
      </div>

      {pathMessage && <div className="path-message" role="status">{pathMessage}</div>}
      {activePath.length > 0 && <div className="path-message path-success" role="status">
        Chemin trouvé : {activePathDescription}
      </div>}
      <div className="neural-stats">
        <span><strong>{visibleGraph.nodes.length}</strong> entités visibles</span>
        <span><strong>{visibleGraph.edges.length}</strong> relations visibles</span>
        {activePath.length > 0 && <span className="path-found"><strong>{activePath.length - 1}</strong> relations dans le chemin</span>}
      </div>

      <div className="graph-workspace neural-workspace">
        <div className="graph-canvas neural-canvas">
          {flowNodes.length > 0 ? (
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              fitView
              fitViewOptions={{ padding: 0.22, maxZoom: 1.15 }}
              minZoom={0.12}
              maxZoom={2}
              nodesDraggable={false}
              nodesConnectable={false}
              elementsSelectable
              panOnScroll
              zoomOnDoubleClick={false}
              onNodeClick={(_, node) => {
                const original = graph?.nodes.find((item) => item.id === node.id) ?? null;
                onSelectNode(original);
                setActivePath([]);
              }}
              onPaneClick={() => onSelectNode(null)}
            >
              <Background color="#263954" gap={28} size={1} />
              <Controls />
              <MiniMap pannable zoomable maskColor="#07111fbb"
                nodeColor={(node) => TYPE_COLORS[String(node.data.kind)]?.border ?? "#94a3b8"} />
            </ReactFlow>
          ) : (
            <div className="graph-empty"><Search size={25} /><strong>Aucune entité correspondante</strong>
              <span>Essayez un autre filtre ou un autre terme.</span></div>
          )}
          <div className="canvas-watermark"><span /> CIVILGRAPH <i>NEURAL EXPLORER</i></div>
        </div>

        <aside className="graph-inspector neural-inspector">
          <div className="inspector-top"><div className="eyebrow">NODE INTELLIGENCE</div>
            <button className="plain-icon" onClick={() => onSelectNode(null)} aria-label="Fermer l'inspecteur"><X size={16} /></button>
          </div>
          {selectedNode ? (
            <>
              <span className="inspector-type" style={{ color: "#f5f8ff", background: TYPE_COLORS[selectedNode.type]?.bg ?? "#334155" }}>
                {TYPE_NAMES[selectedNode.type] ?? selectedNode.type}
              </span>
              <h3>{selectedNode.name}</h3>
              {selectedNode.description && <p className="inspector-description">{selectedNode.description}</p>}
              {selectedNode.category && <div className="detail-chip">{selectedNode.category}</div>}
              {selectedNode.type === "EvidenceSource" && selectedNode.url && (
                <a className="source-link" href={selectedNode.url} target="_blank" rel="noreferrer">
                  Ouvrir la source : {selectedNode.title ?? selectedNode.name}
                </a>
              )}
              {selectedPathologyData && <div className="inspector-sections">
                <RelatedList title="Causes possibles" items={selectedPathologyData.possible_causes} empty="Aucune relation enregistrée." />
                <RelatedList title="Méthodes d'investigation" items={selectedPathologyData.investigation_methods} empty="Aucune méthode enregistrée." />
                <RelatedList title="Réparations documentées dans leur contexte" items={selectedPathologyData.possible_treatments} empty="Aucune réparation documentée dans cette version du graphe." />
              </div>}
              <div className="inspector-note"><CircleAlert size={15} /><span>Les connexions représentent des associations de connaissance. Elles ne constituent pas des diagnostics ou prescriptions confirmés.</span></div>
            </>
          ) : (
            <div className="inspector-empty"><div className="inspector-empty-icon"><Network size={22} /></div>
              <strong>Sélectionnez une entité</strong><span>Inspectez ses propriétés et ses connexions. Les voisins directs seront mis en évidence.</span>
            </div>
          )}
          <div className="inspector-footer"><span>{visibleGraph.nodes.length} entités</span><span>{visibleGraph.edges.length} relations</span></div>
        </aside>
      </div>

      <div className="neural-legend">
        {Object.entries(TYPE_NAMES).map(([key, label]) => (
          <span key={key}><i style={{ background: TYPE_COLORS[key]?.border }} />{label}</span>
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
            <div className="related-copy">
              <span>{item.name}</span>
              {item.category && <small>{item.category}</small>}
              {item.scope && <small><strong>Contexte :</strong> {item.scope}</small>}
              {item.limitation && <small><strong>Limite :</strong> {item.limitation}</small>}
              {item.evidence_url && (
                <a href={item.evidence_url} target="_blank" rel="noreferrer">
                  Source : {item.evidence_title ?? item.evidence_source ?? "document technique"}
                  {item.evidence_organization ? ` · ${item.evidence_organization}` : ""}
                </a>
              )}
            </div>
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
              <RelatedList title="Réparations documentées dans leur contexte" items={selected.possible_treatments} empty="Aucune réparation documentée dans cette version du graphe." />

              {selected.repair_evidence_status === "no_documented_repair" && (
                <div className="scientific-warning" role="status">
                  <CircleAlert size={17} />
                  <div><strong>Pas d’option de réparation retenue</strong><p>Les sources consultées ne documentent pas ici de méthode adaptée au seul intitulé de la pathologie. Le graphe n’invente pas de solution.</p></div>
                </div>
              )}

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

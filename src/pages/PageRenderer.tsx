import { useState } from "react";
import { trpc } from "@/providers/trpc";
import { useLocation, Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Plus, Settings, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";

export default function PageRenderer() {
  const location = useLocation();
  const navigate = useNavigate();
  const utils = trpc.useUtils();
  const { isAuthenticated } = useAuth();

  // Clean up the path to use as the page name (defaulting to "home" or "index" if root)
  const pageName = location.pathname === "/" ? "index" : location.pathname.substring(1);

  const [editMode, setEditMode] = useState(false);

  // Fetch all ui:custom entities
  const { data: entitiesResult, isLoading } = trpc.entity.list.useQuery({
    kind: "ui:custom",
    limit: 500, // fetch all for now, filter client-side
  });

  const deleteEntity = trpc.entity.delete.useMutation({
    onSuccess: () => {
      utils.entity.list.invalidate();
    }
  });

  const createEntity = trpc.entity.create.useMutation({
    onSuccess: () => {
      utils.entity.list.invalidate();
    }
  });

  const updateEntity = trpc.entity.update.useMutation({
    onSuccess: () => {
      utils.entity.list.invalidate();
    }
  });

  const PREBUILT_ENTITIES = [
    {
      name: "Primary Button",
      properties: {
        ui: `<button class="px-4 py-2 bg-primary text-primary-foreground rounded-md shadow hover:bg-primary/90">Click Me</button>`,
        function: "alert('Button clicked!');"
      }
    },
    {
      name: "Heading",
      properties: {
        ui: `<h2 class="text-2xl font-bold tracking-tight">Heading</h2>`,
        function: ""
      }
    },
    {
      name: "Text Block",
      properties: {
        ui: `<p class="text-muted-foreground">This is a text block. You can edit this in the entity properties.</p>`,
        function: ""
      }
    },
    {
      name: "Card",
      properties: {
        ui: `<div class="rounded-xl border bg-card text-card-foreground shadow w-[300px]"><div class="p-6"><h3 class="text-lg font-semibold mb-2">Card Title</h3><p class="text-sm text-muted-foreground">Card content goes here.</p></div></div>`,
        function: ""
      }
    }
  ];

  const handleAddPrebuilt = (template: typeof PREBUILT_ENTITIES[0]) => {
    createEntity.mutate({
      name: `${template.name} - ${Math.floor(Math.random() * 1000)}`,
      kind: "ui:custom",
      properties: template.properties,
      metadata: { page: pageName, position: { x: 50, y: 50 } }
    });
  };

  const handleDragStartPrebuilt = (e: React.DragEvent, template: typeof PREBUILT_ENTITIES[0]) => {
    e.dataTransfer.setData("application/json", JSON.stringify({ type: "new", template }));
    e.dataTransfer.effectAllowed = "copy";
  };

  const handleDragStartExisting = (e: React.DragEvent, entity: typeof pageEntities[0]) => {
    if (!editMode) {
      e.preventDefault();
      return;
    }
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const offsetX = e.clientX - rect.left;
    const offsetY = e.clientY - rect.top;

    e.dataTransfer.setData("application/json", JSON.stringify({ type: "existing", id: entity.id, offsetX, offsetY }));
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!editMode) return;

    const dataString = e.dataTransfer.getData("application/json");
    if (!dataString) return;

    try {
      const data = JSON.parse(dataString);
      const mainRect = e.currentTarget.getBoundingClientRect();
      const padding = 24; // p-6 is 1.5rem = 24px

      let x = e.clientX - mainRect.left + e.currentTarget.scrollLeft - padding;
      let y = e.clientY - mainRect.top + e.currentTarget.scrollTop - padding;

      if (data.type === "new") {
        createEntity.mutate({
          name: `${data.template.name} - ${Math.floor(Math.random() * 1000)}`,
          kind: "ui:custom",
          properties: data.template.properties,
          metadata: { page: pageName, position: { x, y } }
        });
      } else if (data.type === "existing") {
        x -= data.offsetX || 0;
        y -= data.offsetY || 0;

        // Find existing entity to preserve other metadata
        const existingEntity = pageEntities.find(ent => ent.id === data.id);
        if (existingEntity) {
           const meta = (existingEntity.metadata as Record<string, unknown>) || {};
           updateEntity.mutate({
             id: data.id,
             metadata: { ...meta, position: { x, y } }
           });
        }
      }
    } catch (err) {
      console.error("Drop error", err);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!editMode) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };


  // Filter entities by the current page tag in metadata
  const pageEntities = entitiesResult?.items?.filter(entity => {
    const meta = entity.metadata as Record<string, unknown> | null;
    return meta?.page === pageName || (pageName === "index" && (!meta?.page || meta.page === "" || meta.page === "index"));
  }) || [];

  const executeFunction = (code: string) => {
    if (editMode) return; // Don't execute in edit mode
    try {
      // eslint-disable-next-line no-new-func
      const fn = new Function(code);
      fn();
    } catch (e) {
      console.error("Error executing function:", e);
      alert("Error executing function. Check console.");
    }
  };

  const handleDelete = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this component?")) {
      deleteEntity.mutate({ id });
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col">
      {/* Top Action Bar */}
      <header className="h-14 border-b flex items-center justify-between px-6 bg-card/50 shrink-0">
        <div className="font-semibold flex items-center gap-2">
          Page: <span className="text-primary">{pageName}</span>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant={editMode ? "default" : "outline"}
            size="sm"
            onClick={() => {
              if (!isAuthenticated) {
                navigate("/login", { state: { from: location }, replace: true });
                return;
              }
              setEditMode(!editMode);
            }}
          >
            <Settings className="h-4 w-4 mr-2" />
            {editMode ? "Exit Edit Mode" : "Edit Mode"}
          </Button>
          <Button
            size="sm"
            onClick={() => {
              if (!isAuthenticated) {
                navigate("/login", { state: { from: location }, replace: true });
                return;
              }
              navigate("/entities/new");
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Entity
          </Button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main Content Area */}
        <main
          className={`flex-1 p-6 relative overflow-y-auto ${editMode ? "bg-grid-pattern bg-[length:20px_20px]" : ""}`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
        >
          {isLoading ? (
            <div className="text-muted-foreground">Loading components...</div>
          ) : pageEntities.length === 0 ? (
            <div className="w-full h-64 flex flex-col items-center justify-center text-muted-foreground italic gap-4">
              <p>Blank page. No entities found for this page.</p>
              {editMode && (
                <Link to="/entities/new">
                  <Button variant="outline"><Plus className="h-4 w-4 mr-2" />Create One</Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="h-full w-full relative">
              {pageEntities.map((entity) => {
                const meta = entity.metadata as { position?: { x: number; y: number } } | null;
                const pos = meta?.position;

                // If it has a position, position it absolutely, otherwise fallback to relative layout in edit mode
                const style: React.CSSProperties = pos ? {
                  position: 'absolute',
                  left: `${pos.x}px`,
                  top: `${pos.y}px`
                } : {
                  position: 'relative',
                  display: 'inline-block',
                  margin: '10px'
                };

                return (
                <div
                  key={entity.id}
                  draggable={editMode}
                  onDragStart={(e) => handleDragStartExisting(e, entity)}
                  style={style}
                  className={`group transition-all ${
                    editMode
                      ? "border-2 border-dashed border-primary/50 p-4 rounded-md cursor-pointer hover:border-primary cursor-grab active:cursor-grabbing"
                      : "cursor-pointer"
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (editMode) {
                      navigate(`/entities/${entity.id}/edit`);
                    } else {
                      executeFunction(entity.properties?.function as string || "");
                    }
                  }}
                  title={editMode ? "Click to edit" : undefined}
                >
                  {editMode && (
                    <>
                      <div className="absolute -top-3 left-2 bg-background px-1 text-xs text-muted-foreground font-mono">
                        {entity.name}
                      </div>
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute -top-3 -right-3 h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
                        onClick={(e) => handleDelete(e, entity.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </>
                  )}
                  <div
                    className={editMode ? "pointer-events-none" : ""} // prevent child clicks in edit mode so parent handles it
                    dangerouslySetInnerHTML={{ __html: entity.properties?.ui as string || "<div>No UI</div>" }}
                  />
                </div>
              )})}
            </div>
          )}
        </main>

        {/* Sidebar for Edit Mode */}
        {editMode && (
          <aside className="w-64 border-l bg-card/30 p-4 overflow-y-auto shrink-0 hidden md:block">
            <h3 className="font-semibold mb-4 text-sm uppercase tracking-wider text-muted-foreground">Pre-built Elements</h3>
            <div className="space-y-3">
              {PREBUILT_ENTITIES.map((template, idx) => (
                <div
                  key={idx}
                  draggable
                  onDragStart={(e) => handleDragStartPrebuilt(e, template)}
                  className="p-3 border rounded-md cursor-pointer hover:border-primary hover:bg-accent/50 transition-colors flex flex-col items-center gap-2 text-center cursor-grab active:cursor-grabbing"
                  onClick={() => handleAddPrebuilt(template)}
                >
                  <span className="text-sm font-medium">{template.name}</span>
                </div>
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

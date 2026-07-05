import { useState } from "react";
import { trpc } from "@/providers/trpc";
import { useLocation, Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Plus, Settings, Trash2 } from "lucide-react";

export default function PageRenderer() {
  const location = useLocation();
  const navigate = useNavigate();
  const utils = trpc.useUtils();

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
          <Button variant={editMode ? "default" : "outline"} size="sm" onClick={() => setEditMode(!editMode)}>
            <Settings className="h-4 w-4 mr-2" />
            {editMode ? "Exit Edit Mode" : "Edit Mode"}
          </Button>
          <Link to="/entities/new">
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Entity
            </Button>
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-6 relative">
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
          <div className="flex flex-wrap gap-6 items-start">
            {pageEntities.map((entity) => (
              <div
                key={entity.id}
                className={`relative group transition-all ${
                  editMode
                    ? "border-2 border-dashed border-primary/50 p-4 rounded-md cursor-pointer hover:border-primary"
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
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

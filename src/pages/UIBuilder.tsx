import { useState, useEffect } from "react";
import { trpc } from "@/providers/trpc";
import { DraggableComponent } from "@/components/ui-engine/DraggableComponent";
import { DroppableCanvas } from "@/components/ui-engine/DroppableCanvas";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Layout, Type, MousePointerClick, Square, Grid3x3, RefreshCw } from "lucide-react";

export default function UIBuilder() {
  const [rootEntityId, setRootEntityId] = useState<number | null>(null);
  const utils = trpc.useUtils();

  const { data: apps, isLoading: appsLoading } = trpc.entity.list.useQuery({
    kind: "ui:app",
    limit: 1,
  });

  const createApp = trpc.entity.create.useMutation({
    onSuccess: (data) => {
      if (data && data.id) {
        setRootEntityId(data.id);
      }
      utils.entity.list.invalidate({ kind: "ui:app" });
    }
  });

  useEffect(() => {
    if (apps?.items && apps.items.length > 0) {
      setRootEntityId(apps.items[0].id);
    } else if (!appsLoading && (!apps?.items || apps.items.length === 0)) {
      // Create a default app entity if none exist
      createApp.mutate({
        name: "My App",
        kind: "ui:app",
      });
    }
  }, [apps, appsLoading]);

  const resetApp = async () => {
    if (rootEntityId) {
      // Create a new one
      createApp.mutate({
        name: `App ${new Date().getTime()}`,
        kind: "ui:app",
      });
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex gap-4">
      {/* Left Sidebar - Components */}
      <Card className="w-64 flex-shrink-0 flex flex-col h-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Layout className="h-5 w-5 text-primary" />
            Components
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 overflow-hidden p-0">
          <ScrollArea className="h-full px-4 pb-4">
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Layout</h4>
                <div className="space-y-2">
                  <DraggableComponent kind="ui:container" name="Container" icon={<Square className="h-4 w-4" />} />
                  <DraggableComponent kind="ui:grid" name="Grid" icon={<Grid3x3 className="h-4 w-4" />} />
                  <DraggableComponent kind="ui:card" name="Card" icon={<Layout className="h-4 w-4" />} />
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Elements</h4>
                <div className="space-y-2">
                  <DraggableComponent kind="ui:text" name="Text" icon={<Type className="h-4 w-4" />} />
                  <DraggableComponent kind="ui:button" name="Button" icon={<MousePointerClick className="h-4 w-4" />} />
                </div>
              </div>
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Center - Canvas */}
      <Card className="flex-1 flex flex-col h-full">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Canvas</CardTitle>
          <Button variant="outline" size="sm" onClick={resetApp} disabled={createApp.isPending}>
            <RefreshCw className={`h-4 w-4 mr-2 ${createApp.isPending ? 'animate-spin' : ''}`} /> Reset
          </Button>
        </CardHeader>
        <CardContent className="flex-1 overflow-auto bg-muted/30 p-4">
          {rootEntityId ? (
            <DroppableCanvas rootEntityId={rootEntityId} />
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground">
              Loading App...
            </div>
          )}
        </CardContent>
      </Card>

      {/* Right Sidebar - Properties */}
      <Card className="w-80 flex-shrink-0 h-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Properties</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground italic text-center mt-10">
            Select an element on the canvas to edit its properties.
            <br/><br/>
            (Property editing coming soon...)
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

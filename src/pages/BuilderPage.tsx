import { useState } from "react";
import { trpc } from "@/providers/trpc";
import { Plus, Play, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

export default function BuilderPage() {
  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.entity.list.useQuery({
    kind: "DynamicBuilder",
    limit: 10,
  });

  const createMutation = trpc.entity.create.useMutation({
    onSuccess: () => {
      utils.entity.list.invalidate({ kind: "DynamicBuilder" });
    },
  });

  const updateMutation = trpc.entity.update.useMutation({
    onSuccess: () => {
      utils.entity.list.invalidate({ kind: "DynamicBuilder" });
    },
  });

  const handleAddEntity = () => {
    createMutation.mutate({
      name: "New Builder Entity",
      kind: "DynamicBuilder",
      properties: {
        ui: '{"label": "Click Me"}',
        function: 'alert("Hello World");',
      },
      metadata: {
        info: "Created via Builder",
      },
    });
  };

  const handleSave = (id: number, ui: string, func: string, meta: string) => {
    try {
      updateMutation.mutate({
        id,
        properties: { ui, function: func },
        metadata: JSON.parse(meta),
      });
    } catch (err) {
      alert("Invalid JSON in metadata");
    }
  };

  if (isLoading) return <div className="p-8">Loading...</div>;

  const entities = data?.items || [];

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Dynamic Builder</h1>
        <Button onClick={handleAddEntity} disabled={createMutation.isPending}>
          <Plus className="h-4 w-4 mr-2" /> Add Entity
        </Button>
      </div>

      {entities.map((entity) => (
        <EntityEditor key={entity.id} entity={entity} onSave={handleSave} />
      ))}
    </div>
  );
}

function EntityEditor({ entity, onSave }: { entity: any; onSave: any }) {
  const [uiProps, setUiProps] = useState(
    typeof entity.properties?.ui === "string"
      ? entity.properties.ui
      : JSON.stringify(entity.properties?.ui || { label: "Button" }, null, 2)
  );
  const [funcProps, setFuncProps] = useState(
    entity.properties?.function || 'console.log("Executed");'
  );
  const [metaProps, setMetaProps] = useState(
    JSON.stringify(entity.metadata || {}, null, 2)
  );

  const executeLogic = () => {
    try {
      const exec = new Function(funcProps);
      exec();
    } catch (err) {
      console.error("Execution error", err);
      alert("Error executing logic: " + err);
    }
  };

  let parsedUi: any = {};
  try {
    parsedUi = JSON.parse(uiProps);
  } catch (e) {
    // Ignore invalid JSON while typing
  }

  return (
    <Card className="mb-8">
      <CardHeader>
        <CardTitle>{entity.name}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">UI Property (JSON)</label>
              <Textarea
                className="font-mono mt-1"
                rows={4}
                value={uiProps}
                onChange={(e) => setUiProps(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Function Property (JS)</label>
              <Textarea
                className="font-mono mt-1"
                rows={4}
                value={funcProps}
                onChange={(e) => setFuncProps(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Metadata (JSON)</label>
              <Textarea
                className="font-mono mt-1"
                rows={4}
                value={metaProps}
                onChange={(e) => setMetaProps(e.target.value)}
              />
            </div>
            <Button
              variant="outline"
              onClick={() => onSave(entity.id, uiProps, funcProps, metaProps)}
            >
              <Save className="h-4 w-4 mr-2" /> Save Configuration
            </Button>
          </div>

          <div className="space-y-4 p-4 border rounded-lg bg-slate-50 flex flex-col items-center justify-center min-h-[300px]">
            <h3 className="text-sm font-medium text-slate-500 mb-4 uppercase tracking-wider">
              Rendered UI
            </h3>
            <Button size="lg" onClick={executeLogic}>
              {parsedUi?.label || "No Label"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

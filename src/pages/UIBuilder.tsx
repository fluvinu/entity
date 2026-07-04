import { useState } from "react";
import { trpc } from "@/providers/trpc";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus } from "lucide-react";

export default function UIBuilder() {
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [uiHtml, setUiHtml] = useState("<button>Click Me</button>");
  const [funcCode, setFuncCode] = useState("alert('Hello World!');");
  const [metaJson, setMetaJson] = useState("{}");

  const { data: entities, isLoading } = trpc.entity.list.useQuery({
    kind: "ui:custom",
    limit: 100,
  });

  const createEntity = trpc.entity.create.useMutation({
    onSuccess: () => {
      utils.entity.list.invalidate({ kind: "ui:custom" });
      setOpen(false);
      setName("");
      setUiHtml("<button>Click Me</button>");
      setFuncCode("alert('Hello World!');");
      setMetaJson("{}");
    },
  });

  const handleCreate = () => {
    let parsedMeta = {};
    try {
      parsedMeta = JSON.parse(metaJson);
    } catch {
      alert("Invalid JSON in Metadata");
      return;
    }

    createEntity.mutate({
      name: name || "Custom UI Element",
      kind: "ui:custom",
      properties: {
        ui: uiHtml,
        function: funcCode,
      },
      metadata: parsedMeta,
    });
  };

  const executeFunction = (code: string) => {
    try {
      // eslint-disable-next-line no-new-func
      const fn = new Function(code);
      fn();
    } catch (e) {
      console.error("Error executing function:", e);
      alert("Error executing function. Check console.");
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-8rem)] p-6">
      {isLoading ? (
        <div>Loading components...</div>
      ) : (
        <div className="flex flex-wrap gap-6">
          {entities?.items.map((entity) => (
            <div
              key={entity.id}
              className="border border-dashed border-gray-300 p-4 rounded-md cursor-pointer hover:border-primary transition-colors relative group"
              onClick={(e) => {
                e.stopPropagation();
                executeFunction(entity.properties?.function as string || "");
              }}
            >
              <div className="absolute -top-3 left-2 bg-background px-1 text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                {entity.name}
              </div>
              <div
                dangerouslySetInnerHTML={{ __html: entity.properties?.ui as string || "<div>No UI</div>" }}
              />
            </div>
          ))}
          {(!entities?.items || entities.items.length === 0) && (
            <div className="w-full h-64 flex items-center justify-center text-muted-foreground italic">
              Blank page. Click the + button to add a UI component.
            </div>
          )}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            className="absolute bottom-6 right-6 h-14 w-14 rounded-full shadow-lg"
            size="icon"
          >
            <Plus className="h-6 w-6" />
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add Custom Component</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="My Button" />
            </div>
            <div className="space-y-2">
              <Label>UI (HTML)</Label>
              <Textarea
                value={uiHtml}
                onChange={e => setUiHtml(e.target.value)}
                className="font-mono text-sm h-32"
                placeholder="<button class='bg-blue-500 text-white p-2 rounded'>Click</button>"
              />
            </div>
            <div className="space-y-2">
              <Label>Function (JS Code)</Label>
              <Textarea
                value={funcCode}
                onChange={e => setFuncCode(e.target.value)}
                className="font-mono text-sm h-32"
                placeholder="alert('Clicked!');"
              />
            </div>
            <div className="space-y-2">
              <Label>Metadata (JSON)</Label>
              <Textarea
                value={metaJson}
                onChange={e => setMetaJson(e.target.value)}
                className="font-mono text-sm h-24"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createEntity.isPending}>Add Component</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

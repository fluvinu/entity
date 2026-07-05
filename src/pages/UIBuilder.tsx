import { useState } from "react";
import { trpc } from "@/providers/trpc";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, LayoutTemplate, Box } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function UIBuilder() {
  const utils = trpc.useUtils();

  // State for component creation
  const [openComponentDialog, setOpenComponentDialog] = useState(false);
  const [name, setName] = useState("");
  const [uiHtml, setUiHtml] = useState("<button class='bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 rounded-md'>Click Me</button>");
  const [funcCode, setFuncCode] = useState("alert('Hello World!');");
  const [metaJson, setMetaJson] = useState("{}");

  // State for page creation
  const [openPageDialog, setOpenPageDialog] = useState(false);
  const [pageName, setPageName] = useState("");

  // Queries
  const { data: pagesData, isLoading: isLoadingPages } = trpc.entity.list.useQuery({
    kind: "ui:page",
    limit: 100,
  });

  const pages = pagesData?.items || [];
  const [selectedPageId, setSelectedPageId] = useState<string>("");

  const { data: entitiesData, isLoading: isLoadingEntities } = trpc.entity.list.useQuery({
    kind: "ui:custom",
    limit: 500,
  });

  // Filter entities by selected page
  const filteredEntities = entitiesData?.items.filter(
    (e) => String(e.properties?.pageId) === selectedPageId
  ) || [];

  const createEntity = trpc.entity.create.useMutation({
    onSuccess: () => {
      utils.entity.list.invalidate({ kind: "ui:custom" });
      utils.entity.list.invalidate({ kind: "ui:page" });
      setOpenComponentDialog(false);
      setOpenPageDialog(false);
      setName("");
      setPageName("");
      setUiHtml("<button class='bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 rounded-md'>Click Me</button>");
      setFuncCode("alert('Hello World!');");
      setMetaJson("{}");
    },
  });

  const handleCreateComponent = () => {
    if (!selectedPageId) {
      alert("Please select or create a page first.");
      return;
    }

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
        pageId: parseInt(selectedPageId),
      },
      metadata: parsedMeta,
    });
  };

  const handleCreatePage = () => {
    if (!pageName.trim()) {
      alert("Page name is required");
      return;
    }
    createEntity.mutate({
      name: pageName.trim(),
      kind: "ui:page",
      properties: {
        description: "A dynamic page container",
      },
    }, {
      onSuccess: (newPage) => {
        if (newPage?.id) {
          setSelectedPageId(String(newPage.id));
        }
      }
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

  // Automatically select the first page if none is selected
  if (pages.length > 0 && !selectedPageId && !isLoadingPages) {
    setSelectedPageId(String(pages[0].id));
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-2">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <LayoutTemplate className="h-8 w-8 text-primary" />
            UI Builder
          </h1>
          <p className="text-muted-foreground mt-1">
            Build dynamic pages by adding UI entities with behavior.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Select
            value={selectedPageId}
            onValueChange={setSelectedPageId}

          >
            <SelectTrigger className="w-full sm:w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pages.map((p) => (
                <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Dialog open={openPageDialog} onOpenChange={setOpenPageDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" size="icon" title="Create New Page">
                <Plus className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Page</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label>Page Name</Label>
                  <Input value={pageName} onChange={e => setPageName(e.target.value)} placeholder="Home Page" />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-4">
                <Button variant="outline" onClick={() => setOpenPageDialog(false)}>Cancel</Button>
                <Button onClick={handleCreatePage} disabled={createEntity.isPending}>Create Page</Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={openComponentDialog} onOpenChange={setOpenComponentDialog}>
            <DialogTrigger asChild>
              <Button disabled={!selectedPageId} className="whitespace-nowrap">
                <Plus className="h-4 w-4 mr-2" /> Add Component
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px]">
              <DialogHeader>
                <DialogTitle>Add Component to Page</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label>Component Name</Label>
                  <Input value={name} onChange={e => setName(e.target.value)} placeholder="Submit Button" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>UI (HTML)</Label>
                    <Textarea
                      value={uiHtml}
                      onChange={e => setUiHtml(e.target.value)}
                      className="font-mono text-xs h-40"
                      placeholder="<button>Click</button>"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Function (JS Code)</Label>
                    <Textarea
                      value={funcCode}
                      onChange={e => setFuncCode(e.target.value)}
                      className="font-mono text-xs h-40"
                      placeholder="alert('Clicked!');"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Metadata (JSON)</Label>
                  <Textarea
                    value={metaJson}
                    onChange={e => setMetaJson(e.target.value)}
                    className="font-mono text-xs h-24"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-4">
                <Button variant="outline" onClick={() => setOpenComponentDialog(false)}>Cancel</Button>
                <Button onClick={handleCreateComponent} disabled={createEntity.isPending}>Add Component</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="relative min-h-[calc(100vh-14rem)] bg-accent/20 rounded-xl border border-dashed p-6">
        {isLoadingPages || isLoadingEntities ? (
          <div className="flex items-center justify-center h-64 text-muted-foreground">
            Loading...
          </div>
        ) : pages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
            <LayoutTemplate className="h-12 w-12 mb-4 opacity-20" />
            <p>No pages exist yet.</p>
            <Button variant="link" onClick={() => setOpenPageDialog(true)}>Create a page to get started.</Button>
          </div>
        ) : filteredEntities.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
            <Box className="h-12 w-12 mb-4 opacity-20" />
            <p>This page is empty.</p>
            <Button variant="link" onClick={() => setOpenComponentDialog(true)}>Add your first component.</Button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-6">
            {filteredEntities.map((entity) => (
              <Card
                key={entity.id}
                className="overflow-hidden cursor-pointer hover:border-primary transition-colors group relative"
                onClick={(e) => {
                  e.stopPropagation();
                  executeFunction(entity.properties?.function as string || "");
                }}
              >
                <div className="absolute top-0 left-0 right-0 bg-primary/10 px-2 py-1 text-[10px] font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity flex justify-between items-center">
                  <span>{entity.name}</span>
                  <span>Entity #{entity.id}</span>
                </div>
                <CardContent className="p-6 mt-2 flex items-center justify-center min-w-[120px] min-h-[80px]">
                  <div
                    dangerouslySetInnerHTML={{ __html: entity.properties?.ui as string || "<div>No UI</div>" }}
                  />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

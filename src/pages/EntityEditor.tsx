import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router";
import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import Editor from "@monaco-editor/react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Save, ArrowLeft, Box, Tag, Settings, FileJson, Maximize, X } from "lucide-react";

export default function EntityEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = !!id;
  const entityId = id ? parseInt(id) : 0;

  const { data: existingEntity } = trpc.entity.byId.useQuery({ id: entityId }, { enabled: isEditing });
  const utils = trpc.useUtils();
  const createMutation = trpc.entity.create.useMutation({
    onSuccess: (data) => { utils.entity.list.invalidate(); utils.entity.stats.invalidate(); if (data?.id) navigate(`/entities/${data.id}`); else navigate('/'); },
  });
  const updateMutation = trpc.entity.update.useMutation({
    onSuccess: (data) => { utils.entity.list.invalidate(); utils.entity.byId.invalidate({ id: entityId }); if (data?.id) navigate(`/entities/${data.id}`); else navigate('/'); },
  });

  const [name, setName] = useState("");
  const [kind, setKind] = useState("ui:custom"); // default to custom UI as requested
  const [version, setVersion] = useState("1.0");
  const [propertiesJson, setPropertiesJson] = useState("{}");
  const [stateJson, setStateJson] = useState("{}");
  const [metadataJson, setMetadataJson] = useState("{}");
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Dedicated states for UI logic
  const [uiHtml, setUiHtml] = useState("");
  const [funcCode, setFuncCode] = useState("");
  const [attachedPage, setAttachedPage] = useState("");
  const [fullscreenField, setFullscreenField] = useState<{ field: string, language: string, value: string, setter: (val: string) => void } | null>(null);

  useEffect(() => {
    if (existingEntity) {
      setName(existingEntity.name);
      setKind(existingEntity.kind);
      setVersion(existingEntity.version);

      const props = existingEntity.properties as Record<string, unknown> ?? {};
      const meta = existingEntity.metadata as Record<string, unknown> ?? {};

      // Extract ui/function from properties
      if (props.ui !== undefined) {
        setUiHtml(props.ui as string);
      }
      if (props.function !== undefined) {
        setFuncCode(props.function as string);
      }

      // Extract page from metadata
      if (meta.page !== undefined) {
        setAttachedPage(meta.page as string);
      }

      // Clone so we can show the rest without duplication
      const remainingProps = { ...props };
      delete remainingProps.ui;
      delete remainingProps.function;

      const remainingMeta = { ...meta };
      delete remainingMeta.page;

      setPropertiesJson(JSON.stringify(remainingProps, null, 2));
      setStateJson(JSON.stringify(existingEntity.state ?? {}, null, 2));
      setMetadataJson(JSON.stringify(remainingMeta, null, 2));
    }
  }, [existingEntity]);

  const validateJson = (str: string, field: string): Record<string, unknown> | null => {
    try {
      const parsed = JSON.parse(str);
      if (typeof parsed !== "object" || parsed === null) { setErrors((prev) => ({ ...prev, [field]: "Must be a valid JSON object" })); return null; }
      setErrors((prev) => { const next = { ...prev }; delete next[field]; return next; });
      return parsed;
    } catch { setErrors((prev) => ({ ...prev, [field]: "Invalid JSON" })); return null; }
  };

  const handleSubmit = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = "Name is required";

    let properties = validateJson(propertiesJson, "properties") as Record<string, unknown> | null;
    const state = validateJson(stateJson, "state");
    let metadata = validateJson(metadataJson, "metadata") as Record<string, unknown> | null;

    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return; }

    // Merge back UI and page logic
    properties = properties ?? {};
    if (uiHtml) properties.ui = uiHtml;
    if (funcCode) properties.function = funcCode;

    metadata = metadata ?? {};
    if (attachedPage) metadata.page = attachedPage;

    const payload = { name: name.trim(), kind, version, properties, state: state ?? {}, metadata };

    if (isEditing) updateMutation.mutate({ id: entityId, ...payload });
    else createMutation.mutate(payload);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {fullscreenField && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 p-4 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold capitalize">{fullscreenField.field} Editor</h2>
            <Button variant="outline" size="icon" onClick={() => setFullscreenField(null)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex-1 border rounded-md overflow-hidden bg-background">
            <Editor
              height="100%"
              defaultLanguage={fullscreenField.language}
              value={fullscreenField.value}
              onChange={(value) => fullscreenField.setter(value || "")}
              theme="vs-dark"
              options={{ minimap: { enabled: true } }}
            />
          </div>
        </div>
      )}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to={isEditing ? `/entities/${id}` : "/"}><Button variant="outline" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{isEditing ? "Edit Entity" : "New Entity"}</h1>
            <p className="text-muted-foreground text-sm">{isEditing ? `Editing entity #${id}` : "Create a new universal entity"}</p>
          </div>
        </div>
        <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending}><Save className="h-4 w-4 mr-2" />Save Entity</Button>
      </div>

      <Tabs defaultValue="ui-logic" className="space-y-4">
        <TabsList>
          <TabsTrigger value="ui-logic"><FileJson className="h-4 w-4 mr-1" />UI & Logic</TabsTrigger>
          <TabsTrigger value="identity"><Tag className="h-4 w-4 mr-1" />Identity</TabsTrigger>
          <TabsTrigger value="properties"><FileJson className="h-4 w-4 mr-1" />Properties</TabsTrigger>
          <TabsTrigger value="state"><Settings className="h-4 w-4 mr-1" />State</TabsTrigger>
          <TabsTrigger value="metadata"><Box className="h-4 w-4 mr-1" />Metadata</TabsTrigger>
        </TabsList>

        <TabsContent value="ui-logic">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><FileJson className="h-5 w-5 text-primary" />UI & Logic</CardTitle><CardDescription>Visual representation and logic for custom components.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="attachedPage">Attached Page</Label>
                <Input id="attachedPage" value={attachedPage} onChange={(e) => setAttachedPage(e.target.value)} placeholder="index" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>UI (HTML)</Label>
                  <Button variant="ghost" size="sm" onClick={() => setFullscreenField({ field: 'ui', language: 'html', value: uiHtml, setter: setUiHtml })}><Maximize className="h-4 w-4 mr-2" /> Expand</Button>
                </div>
                <div className="h-[200px] border rounded-md overflow-hidden"><Editor height="100%" defaultLanguage="html" value={uiHtml} onChange={(value) => setUiHtml(value || "")} theme="vs-dark" options={{ minimap: { enabled: false } }} /></div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Function (JS Code)</Label>
                  <Button variant="ghost" size="sm" onClick={() => setFullscreenField({ field: 'function', language: 'javascript', value: funcCode, setter: setFuncCode })}><Maximize className="h-4 w-4 mr-2" /> Expand</Button>
                </div>
                <div className="h-[200px] border rounded-md overflow-hidden"><Editor height="100%" defaultLanguage="javascript" value={funcCode} onChange={(value) => setFuncCode(value || "")} theme="vs-dark" options={{ minimap: { enabled: false } }} /></div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="identity">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Tag className="h-5 w-5 text-primary" />Identity</CardTitle><CardDescription>Defines what uniquely identifies the Entity.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name <span className="text-red-500">*</span></Label>
                  <Input id="name" value={name} onChange={(e) => { setName(e.target.value); setErrors((prev) => { const next = { ...prev }; delete next.name; return next; }); }} placeholder="Entity name" className={errors.name ? "border-red-500" : ""} />
                  {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kind">Kind</Label>
                  <Input id="kind" value={kind} onChange={(e) => setKind(e.target.value)} placeholder="ui:custom" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="version">Version</Label>
                <Input id="version" value={version} onChange={(e) => setVersion(e.target.value)} placeholder="1.0" />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="properties">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2"><FileJson className="h-5 w-5 text-primary" />Properties</CardTitle>
                <CardDescription>Describes what the Entity is.</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setFullscreenField({ field: 'properties', language: 'json', value: propertiesJson, setter: setPropertiesJson })}><Maximize className="h-4 w-4 mr-2" /> Expand</Button>
            </CardHeader>
            <CardContent><div className={`h-[400px] border rounded-md overflow-hidden ${errors.properties ? "border-red-500" : ""}`}><Editor height="100%" defaultLanguage="json" value={propertiesJson} onChange={(value) => setPropertiesJson(value || "")} theme="vs-dark" options={{ minimap: { enabled: false } }} /></div>{errors.properties && <p className="text-xs text-red-500 mt-2">{errors.properties}</p>}</CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="state">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2"><Settings className="h-5 w-5 text-primary" />State</CardTitle>
                <CardDescription>Represents runtime information.</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setFullscreenField({ field: 'state', language: 'json', value: stateJson, setter: setStateJson })}><Maximize className="h-4 w-4 mr-2" /> Expand</Button>
            </CardHeader>
            <CardContent><div className={`h-[400px] border rounded-md overflow-hidden ${errors.state ? "border-red-500" : ""}`}><Editor height="100%" defaultLanguage="json" value={stateJson} onChange={(value) => setStateJson(value || "")} theme="vs-dark" options={{ minimap: { enabled: false } }} /></div>{errors.state && <p className="text-xs text-red-500 mt-2">{errors.state}</p>}</CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="metadata">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2"><Box className="h-5 w-5 text-primary" />Metadata</CardTitle>
                <CardDescription>Extra information about the Entity.</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setFullscreenField({ field: 'metadata', language: 'json', value: metadataJson, setter: setMetadataJson })}><Maximize className="h-4 w-4 mr-2" /> Expand</Button>
            </CardHeader>
            <CardContent><div className={`h-[400px] border rounded-md overflow-hidden ${errors.metadata ? "border-red-500" : ""}`}><Editor height="100%" defaultLanguage="json" value={metadataJson} onChange={(value) => setMetadataJson(value || "")} theme="vs-dark" options={{ minimap: { enabled: false } }} /></div>{errors.metadata && <p className="text-xs text-red-500 mt-2">{errors.metadata}</p>}</CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

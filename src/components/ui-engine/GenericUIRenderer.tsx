import React, { useState } from "react";
import { trpc } from "@/providers/trpc";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface GenericUIRendererProps {
  entityId: number;
}

export function GenericUIRenderer({ entityId }: GenericUIRendererProps) {
  const { data: entity, isLoading } = trpc.entity.withDetails.useQuery({ id: entityId });

  if (isLoading) {
    return <Skeleton className="h-full w-full" />;
  }

  if (!entity) {
    return <div className="text-red-500">Entity not found</div>;
  }

  // Children entities via "contains" relation
  const children = entity.outgoingRelations?.filter((r) => r.relation === "contains") || [];

  const utils = trpc.useUtils();
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const createEntity = trpc.entity.create.useMutation();
  const createRelation = trpc.relation.create.useMutation({
    onSuccess: () => {
      utils.entity.withDetails.invalidate({ id: entityId });
    }
  });

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (["ui:container", "ui:grid", "ui:card", "ui:app"].includes(entity.kind)) {
      setIsDraggingOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);

    if (!["ui:container", "ui:grid", "ui:card", "ui:app"].includes(entity.kind)) {
        return;
    }

    const dataString = e.dataTransfer.getData('application/json');
    if (!dataString) return;

    try {
      const data = JSON.parse(dataString);
      const { kind, name } = data;

      // 1. Create the new entity
      const newEntity = await createEntity.mutateAsync({
        name: `New ${name}`,
        kind: kind,
        properties: kind === 'ui:text' ? { content: 'New Text' } : kind === 'ui:button' ? { label: 'Click Me' } : {},
      });

      // 2. Relate it to the current entity
      if (newEntity && newEntity.id) {
        await createRelation.mutateAsync({
          sourceId: entityId,
          relation: 'contains',
          targetId: newEntity.id,
        });
      }
    } catch (error) {
      console.error('Error handling drop:', error);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`p-4 border rounded relative group transition-colors ${
        isDraggingOver ? 'border-primary bg-primary/5 border-dashed' : ''
      }`}
      style={{
        ...((entity.properties?.style as React.CSSProperties) || {}),
      }}
    >
      <div className="absolute top-0 left-0 bg-primary text-primary-foreground text-xs px-2 py-1 rounded-br opacity-0 group-hover:opacity-100 transition-opacity">
        {entity.name} ({entity.kind})
      </div>

      {(entity.kind === "ui:container" || entity.kind === "ui:app") && (
        <div className="flex flex-col gap-2 min-h-[50px]">
          {children.map((child) => (
            <GenericUIRenderer key={child.id} entityId={child.targetId as number} />
          ))}
          {children.length === 0 && <div className="text-muted-foreground italic text-sm p-4 border border-dashed rounded text-center">Empty Container</div>}
        </div>
      )}

      {entity.kind === "ui:grid" && (
        <div className="grid grid-cols-2 gap-4">
          {children.map((child) => (
            <GenericUIRenderer key={child.id} entityId={child.targetId as number} />
          ))}
          {children.length === 0 && <div className="col-span-2 text-muted-foreground italic text-sm p-4 border border-dashed rounded text-center">Empty Grid</div>}
        </div>
      )}

      {entity.kind === "ui:text" && (
        <span style={((entity.properties?.style as React.CSSProperties) || {})}>
          {(entity.properties?.content as string) || "Text content"}
        </span>
      )}

      {entity.kind === "ui:button" && (
        <Button variant={(entity.properties?.variant as any) || "default"} size={(entity.properties?.size as any) || "default"}>
          {(entity.properties?.label as string) || "Button"}
        </Button>
      )}

      {entity.kind === "ui:card" && (
        <Card>
          <CardContent className="p-4">
            {children.map((child) => (
              <GenericUIRenderer key={child.id} entityId={child.targetId as number} />
            ))}
            {children.length === 0 && <div className="text-muted-foreground italic text-sm text-center">Empty Card</div>}
          </CardContent>
        </Card>
      )}

      {!["ui:container", "ui:grid", "ui:text", "ui:button", "ui:card", "ui:app"].includes(entity.kind) && (
        <div className="p-4 border border-dashed border-red-500 rounded bg-red-50 text-red-500">
          Unsupported UI Component: {entity.kind}
        </div>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import { GenericUIRenderer } from './GenericUIRenderer';
import { trpc } from '@/providers/trpc';
import { Loader2 } from 'lucide-react';

interface DroppableCanvasProps {
  rootEntityId: number;
}

export function DroppableCanvas({ rootEntityId }: DroppableCanvasProps) {
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const utils = trpc.useUtils();

  const createEntity = trpc.entity.create.useMutation();
  const createRelation = trpc.relation.create.useMutation({
    onSuccess: () => {
      utils.entity.withDetails.invalidate({ id: rootEntityId });
    }
  });

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(true);
  };

  const handleDragLeave = () => {
    setIsDraggingOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);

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

      // 2. Relate it to the root entity
      if (newEntity && newEntity.id) {
        await createRelation.mutateAsync({
          sourceId: rootEntityId,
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
      className={`min-h-[500px] border-2 rounded-lg p-6 transition-colors ${
        isDraggingOver ? 'border-primary bg-primary/5 border-dashed' : 'border-border bg-background'
      }`}
    >
      {(createEntity.isPending || createRelation.isPending) && (
        <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10 rounded-lg">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}
      <GenericUIRenderer entityId={rootEntityId} />
    </div>
  );
}

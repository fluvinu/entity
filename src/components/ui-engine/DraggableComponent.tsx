import React from 'react';

interface DraggableComponentProps {
  kind: string;
  name: string;
  icon?: React.ReactNode;
}

export function DraggableComponent({ kind, name, icon }: DraggableComponentProps) {
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ kind, name }));
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      className="flex items-center gap-2 p-2 border rounded cursor-grab hover:bg-accent hover:text-accent-foreground"
    >
      {icon}
      <span className="text-sm font-medium">{name}</span>
    </div>
  );
}

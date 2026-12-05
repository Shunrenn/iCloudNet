import React from 'react';
import { PacketLayersWidget } from './PacketLayersWidget';
import { FilterPlaygroundWidget } from './FilterPlaygroundWidget';

export interface LessonWidgetComponentProps {
  data: unknown;
  onProgress?: (done: number, total: number) => void;
}

export interface WidgetRegistration {
  component: React.ComponentType<LessonWidgetComponentProps>;
  progressUnit: string;
}

export const WIDGET_REGISTRY: Record<string, WidgetRegistration | null> = {
  packetLayers: {
    component: PacketLayersWidget as React.ComponentType<LessonWidgetComponentProps>,
    progressUnit: 'layers opened',
  },
  filterPlayground: {
    component: FilterPlaygroundWidget as React.ComponentType<LessonWidgetComponentProps>,
    progressUnit: 'filters tried',
  },
};

export function getWidgetRegistration(name?: string): WidgetRegistration | null {
  if (!name) return null;
  return WIDGET_REGISTRY[name] ?? null;
}

import type { Step, Structure } from '../../api/attempts';

export interface ViewProps {
  structure: Structure;
  steps: Step[];
  index: number;
  isBug: boolean;
}

import { CASCADE_TREE_SELECTION_STRATEGY, INDEPENDENT_TREE_SELECTION_STRATEGY } from './strategies';

import type { ITreeSelectionStrategy } from './strategies';

const TREE_SELECTION_STRATEGIES = {
  cascade: CASCADE_TREE_SELECTION_STRATEGY,
  independent: INDEPENDENT_TREE_SELECTION_STRATEGY,
} satisfies Record<string, ITreeSelectionStrategy>;

export type TTreeSelectionBehavior = keyof typeof TREE_SELECTION_STRATEGIES;

export const getTreeSelectionStrategy = (behavior: TTreeSelectionBehavior = 'cascade'): ITreeSelectionStrategy =>
  TREE_SELECTION_STRATEGIES[behavior];

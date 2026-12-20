import { MultipleSelectList as MultipleSelectListComponent } from './multiple';
import { MultipleTreeSelectList } from './tree';

export const MultipleSelectList: typeof MultipleSelectListComponent & { Tree: typeof MultipleTreeSelectList } =
  Object.assign(MultipleSelectListComponent, { Tree: MultipleTreeSelectList });

import type { FormattedInputEditorState, FormattedInputSelection, IFormattedInputWebRenderModel } from '../core';
import {
  createFormattedInputEditorState,
  FormattedInputSelectionService,
  FormattedInputWebProjectionBuilder,
} from '../core';
import type { FormattedInputPluginPipeline } from './pipeline';
import { FormattedInputPluginContext } from './plugin';

export class FormattedInputPluginProjection {
  private readonly _selectionService = new FormattedInputSelectionService();

  private readonly _builder = new FormattedInputWebProjectionBuilder();

  createState(
    pipeline: FormattedInputPluginPipeline,
    rawValue: string,
    selection: FormattedInputSelection,
  ): FormattedInputEditorState {
    const context = pipeline.execute(
      new FormattedInputPluginContext({
        phase: 'createState',
        rawValue,
        rawOffset: selection.focus.position.rawOffset,
        selection,
      }),
    );
    const pluginState = context.getState();

    if (pluginState !== null) {
      return pluginState;
    }

    const state = createFormattedInputEditorState(rawValue);
    const normalizedSelection = this._selectionService.normalizeSelection(state, selection);

    return state.withSelection(normalizedSelection);
  }

  build(pipeline: FormattedInputPluginPipeline, state: FormattedInputEditorState): IFormattedInputWebRenderModel {
    const context = pipeline.execute(
      new FormattedInputPluginContext({
        phase: 'buildProjection',
        rawValue: state.getRawValue(),
        rawOffset: state.selection.focus.position.rawOffset,
        state,
      }),
    );
    const projection = context.getProjection() ?? this._builder.build(state);
    const resolvedContext = pipeline.execute(
      new FormattedInputPluginContext({
        phase: 'afterProjection',
        rawValue: state.getRawValue(),
        rawOffset: state.selection.focus.position.rawOffset,
        state,
        projection,
      }),
    );

    return resolvedContext.getProjection() ?? projection;
  }
}

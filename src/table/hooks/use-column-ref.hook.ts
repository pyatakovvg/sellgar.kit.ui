import { useState } from 'react';

import { createColumnRef } from '../runtime/columns/reference/column-reference';

import type { TableColumnRef } from '../runtime/columns/reference/column-reference';

export const useColumnRef = (): TableColumnRef => useState(createColumnRef)[0];

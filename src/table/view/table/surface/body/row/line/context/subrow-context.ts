import React from 'react';

import type { SubrowLayout } from '../../../../../../../runtime/subrows/subrow-layout';

export const SubrowContext = React.createContext<SubrowLayout | undefined>(undefined);

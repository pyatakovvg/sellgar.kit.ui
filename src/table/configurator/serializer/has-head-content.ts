import React from 'react';

/** Inspect declaration content without executing user components. */
export const hasHeadContent = (label: React.ReactNode): boolean =>
  React.Children.toArray(label).some((child) => {
    if (typeof child === 'string') return child.trim().length > 0;
    if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment)
      return hasHeadContent(child.props.children);
    return true;
  });

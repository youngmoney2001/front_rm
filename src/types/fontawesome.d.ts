declare module '@fortawesome/react-fontawesome' {
  import * as React from 'react';

  export interface FontAwesomeIconProps extends React.SVGProps<SVGSVGElement> {
    icon: any;
    mask?: any;
    className?: string;
    size?: string;
    spin?: boolean;
    pulse?: boolean;
    border?: boolean;
    fixedWidth?: boolean;
    inverse?: boolean;
    listItem?: boolean;
    flip?: string;
    rotation?: number;
    pull?: string;
    transform?: string | object;
    symbol?: boolean | string;
    title?: string;
    style?: React.CSSProperties;
  }

  export const FontAwesomeIcon: React.FC<FontAwesomeIconProps>;
}

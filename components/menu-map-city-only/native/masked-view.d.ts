// MaskedView 0.3.2 declares a base class using NativeMethods, removed in React Native 0.88.
declare module '@react-native-masked-view/masked-view' {
  import type { ComponentType, ReactElement } from 'react';
  import type { ViewProps } from 'react-native';

  const MaskedView: ComponentType<ViewProps & {
    maskElement: ReactElement;
    androidRenderingMode?: 'hardware' | 'software';
  }>;
  export default MaskedView;
}

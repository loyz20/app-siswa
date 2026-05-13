import * as Haptics from 'expo-haptics';
import { Platform, TouchableOpacity, TouchableOpacityProps } from 'react-native';

export function HapticTab(props: any) {
  return (
    <TouchableOpacity
      {...props}
      onPressIn={(ev) => {
        if (Platform.OS !== 'web') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        props.onPressIn?.(ev);
      }}
    />
  );
}

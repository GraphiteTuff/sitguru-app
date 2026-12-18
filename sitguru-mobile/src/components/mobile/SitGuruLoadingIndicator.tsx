import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  View,
  type ViewProps,
} from 'react-native';
import { PawPrint } from 'lucide-react-native';

type Props = ViewProps & {
  size?: 'small' | 'large' | number;
  color?: string;
  animating?: boolean;
  hidesWhenStopped?: boolean;
};

/** Shared in-app activity indicator: stationary sideways paw, rotating ring. */
export default function SitGuruLoadingIndicator({
  size = 'small',
  color = '#0D5C3A',
  animating = true,
  hidesWhenStopped = true,
  style,
  accessibilityLabel = 'Loading',
  ...props
}: Props) {
  const diameter = typeof size === 'number' ? size : size === 'large' ? 36 : 20;
  const ringWidth = Math.max(1.5, diameter * 0.075);
  const rotation = useRef(new Animated.Value(0)).current;
  // Default to the static mark until the device's motion preference is known.
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active) setReduceMotion(enabled);
    }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    rotation.setValue(0);
    if (!animating || reduceMotion) return;
    const animation = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 950,
        easing: Easing.linear,
        useNativeDriver: true,
        isInteraction: false,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [animating, reduceMotion, rotation]);

  const spin = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const ringStyle = { width: diameter, height: diameter, borderRadius: diameter / 2, borderWidth: ringWidth };

  return (
    <View
      {...props}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessible={animating}
      style={[styles.shell, { width: diameter, height: diameter }, style,
        !animating && hidesWhenStopped ? styles.hidden : null]}
    >
      <View style={[styles.ring, ringStyle, { borderColor: color, opacity: 0.25 }]} />
      <Animated.View
        style={[styles.ring, ringStyle, {
          borderColor: 'transparent',
          borderTopColor: color,
          borderRightColor: color,
          transform: [{ rotate: spin }],
        }]}
      />
      <PawPrint color={color} size={diameter * 0.53} strokeWidth={2.3} />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  ring: { position: 'absolute' },
  hidden: { opacity: 0 },
});

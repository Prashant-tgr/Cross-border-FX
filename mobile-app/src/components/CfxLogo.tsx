import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

interface CfxLogoProps {
  size?: number;
  borderRadius?: number;
}

export default function CfxLogo({ size = 36, borderRadius = size * 0.22 }: CfxLogoProps) {
  return (
    <View
      style={[
        styles.logoWrap,
        {
          width: size,
          height: size,
          aspectRatio: 1,
          borderRadius,
        },
      ]}
    >
      <Image
        source={require('../../assets/splash-icon.png')}
        style={[styles.logoImage, { width: size, height: size, borderRadius }]}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  logoWrap: {
    overflow: 'hidden',
  },
  logoImage: {
    flexShrink: 0,
  },
});

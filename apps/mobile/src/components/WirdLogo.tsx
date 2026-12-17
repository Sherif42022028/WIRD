import React from 'react';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';
import { palette } from '@wird/design-tokens';

interface WirdLogoProps {
  size?: number;
  color?: string;
  accentColor?: string;
}

/**
 * Minimal geometric eight-point Rub el Hizb emblem with a subtle inner crescent,
 * crafted for WIRD's restrained emerald-and-gold visual identity.
 */
export function WirdLogo({
  size = 64,
  color = palette.mutedGold,
  accentColor = palette.softGold,
}: WirdLogoProps): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      {/* Outer rotated squares forming an Islamic 8-point geometric star */}
      <Polygon
        points="50,8 80,20 92,50 80,80 50,92 20,80 8,50 20,20"
        stroke={color}
        strokeWidth="2.2"
        fill="none"
      />
      <Polygon
        points="50,15 74,26 85,50 74,74 50,85 26,74 15,50 26,26"
        stroke={accentColor}
        strokeWidth="1.2"
        strokeOpacity="0.65"
        fill="none"
      />
      {/* Subtle inner medallion ring */}
      <Circle
        cx="50"
        cy="50"
        r="24"
        stroke={color}
        strokeWidth="1.5"
        strokeOpacity="0.85"
      />
      {/* Minimal crescent + star accent */}
      <Path
        d="M55.5 38.5C49.5 39.2 45 44.2 45 50.2C45 56.2 49.5 61.2 55.5 61.9C53.6 62.7 51.4 63 49.2 62.7C42.8 61.9 38 56.5 38 50C38 43.5 42.8 38.1 49.2 37.3C51.4 37 53.6 37.5 55.5 38.5Z"
        fill={accentColor}
      />
      <Circle cx="59" cy="46" r="2.3" fill={color} />
    </Svg>
  );
}

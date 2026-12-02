import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { accent, neutral } from '@/theme/colors';

/**
 * FilterIcons
 * ------------
 * The glyphs of the sticky filter bar, its selects and the filter sheet
 * (Figma 'Filter select', 'Filter sheet'). Source artwork lives in
 * assets/icons/ (calendar.svg, sort.svg, platforms.svg, chevron-*.svg,
 * check.svg, lock-small.svg); paths are inlined so the colour can be set.
 *
 * One job: draw the filter glyphs.
 */

type Props = { color?: string };

const STROKE = { strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;

export function CalendarIcon({ color = neutral.textMid }: Props) {
  return (
    <Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
      <Path {...STROKE} stroke={color} d="M2.91667 2.33333H11.0833C11.7277 2.33333 12.25 2.85567 12.25 3.5V11.6667C12.25 12.311 11.7277 12.8333 11.0833 12.8333H2.91667C2.27233 12.8333 1.75 12.311 1.75 11.6667V3.5C1.75 2.85567 2.27233 2.33333 2.91667 2.33333Z" />
      <Path {...STROKE} stroke={color} d="M9.33333 1.16667V3.5" />
      <Path {...STROKE} stroke={color} d="M4.66667 1.16667V3.5" />
      <Path {...STROKE} stroke={color} d="M1.75 5.83333H12.25" />
    </Svg>
  );
}

export function SortIcon({ color = neutral.textMid }: Props) {
  return (
    <Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
      <Path {...STROKE} stroke={color} d="M12.25 9.33333L9.91667 11.6667L7.58333 9.33333" />
      <Path {...STROKE} stroke={color} d="M9.91667 11.6667V2.33333" />
      <Path {...STROKE} stroke={color} d="M1.75 4.66667L4.08333 2.33333L6.41667 4.66667" />
      <Path {...STROKE} stroke={color} d="M4.08333 2.33333V11.6667" />
    </Svg>
  );
}

export function PlatformsIcon({ color = neutral.textMid }: Props) {
  return (
    <Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
      <Path {...STROKE} stroke={color} d="M2.33333 1.75H5.25C5.57217 1.75 5.83333 2.01117 5.83333 2.33333V5.25C5.83333 5.57217 5.57217 5.83333 5.25 5.83333H2.33333C2.01117 5.83333 1.75 5.57217 1.75 5.25V2.33333C1.75 2.01117 2.01117 1.75 2.33333 1.75Z" />
      <Path {...STROKE} stroke={color} d="M8.75 1.75H11.6667C11.9888 1.75 12.25 2.01117 12.25 2.33333V5.25C12.25 5.57217 11.9888 5.83333 11.6667 5.83333H8.75C8.42783 5.83333 8.16667 5.57217 8.16667 5.25V2.33333C8.16667 2.01117 8.42783 1.75 8.75 1.75Z" />
      <Path {...STROKE} stroke={color} d="M8.75 8.16667H11.6667C11.9888 8.16667 12.25 8.42783 12.25 8.75V11.6667C12.25 11.9888 11.9888 12.25 11.6667 12.25H8.75C8.42783 12.25 8.16667 11.9888 8.16667 11.6667V8.75C8.16667 8.42783 8.42783 8.16667 8.75 8.16667Z" />
      <Path {...STROKE} stroke={color} d="M2.33333 8.16667H5.25C5.57217 8.16667 5.83333 8.42783 5.83333 8.75V11.6667C5.83333 11.9888 5.57217 12.25 5.25 12.25H2.33333C2.01117 12.25 1.75 11.9888 1.75 11.6667V8.75C1.75 8.42783 2.01117 8.16667 2.33333 8.16667Z" />
    </Svg>
  );
}

/** 14px down chevron: the select's 'opens a list' mark. */
export function ChevronDownIcon({ color = neutral.textMid }: Props) {
  return (
    <Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
      <Path {...STROKE} stroke={color} d="M3.5 5.25L7 8.75L10.5 5.25" />
    </Svg>
  );
}

/** 16px up chevron: an open sheet section. */
export function ChevronUpIcon({ color = neutral.textMid }: Props) {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
      <Path {...STROKE} stroke={color} d="M12 10L8 6L4 10" />
    </Svg>
  );
}

/** 16px right chevron: a closed sheet section. */
export function ChevronRightIcon({ color = neutral.textMid }: Props) {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
      <Path {...STROKE} stroke={color} d="M6 12L10 8L6 4" />
    </Svg>
  );
}

export function CheckIcon({ color = accent.indigo }: Props) {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
      <Path {...STROKE} stroke={color} d="M15 4.5L6.75 12.75L3 9" />
    </Svg>
  );
}

export function LockIcon({ color = 'rgba(255,255,255,0.2)' }: Props) {
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
      <Path {...STROKE} stroke={color} d="M10 13V15M4 19H16C16.5304 19 17.0391 18.7893 17.4142 18.4142C17.7893 18.0391 18 17.5304 18 17V11C18 10.4696 17.7893 9.96086 17.4142 9.58579C17.0391 9.21071 16.5304 9 16 9H4C3.46957 9 2.96086 9.21071 2.58579 9.58579C2.21071 9.96086 2 10.4696 2 11V17C2 17.5304 2.21071 18.0391 2.58579 18.4142C2.96086 18.7893 3.46957 19 4 19ZM14 9V5C14 3.93913 13.5786 2.92172 12.8284 2.17157C12.0783 1.42143 11.0609 1 10 1C8.93913 1 7.92172 1.42143 7.17157 2.17157C6.42143 2.92172 6 3.93913 6 5V9H14Z" />
    </Svg>
  );
}

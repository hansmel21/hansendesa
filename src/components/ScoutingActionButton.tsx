import React from 'react';

import Button from './Button';

interface ScoutingActionButtonProps {
  disabled: boolean;
  onPress: () => void;
}

export default function ScoutingActionButton({ disabled, onPress }: ScoutingActionButtonProps) {
  return (
    <Button
      label="Scout More"
      onPress={onPress}
      disabled={disabled}
      variant="secondary"
      caption={
        disabled
          ? 'This recruit has already been scouted this week. Advance the week to scout him again.'
          : 'Increase confidence, tighten ranges, and reveal more detail.'
      }
    />
  );
}

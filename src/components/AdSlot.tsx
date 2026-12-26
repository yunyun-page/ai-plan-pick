interface AdSlotProps {
  slotId: string;
}

/**
 * 수익화가 결정되기 전까지 광고 영역을 노출하지 않는다.
 * 슬롯 위치 마커만 DOM에 남겨 향후 광고 삽입 지점을 유지한다.
 */
export function AdSlot({ slotId }: AdSlotProps) {
  return <div data-ad-slot={slotId} hidden aria-hidden="true" />;
}

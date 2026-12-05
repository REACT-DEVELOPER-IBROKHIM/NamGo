import type { Hotel } from "@namgo/shared";
import { BedIcon } from "@/components/icons";
import type { HotelBadgeKind } from "@/lib/hotels";
import { formatPrice } from "@/lib/hotels";
import { useT } from "@/lib/i18n/client";
import { PlacePin } from "./PlacePin";
import { PIN_COLORS } from "./pin-colors";
import type { PinDetail } from "./pin-layout";

type HotelPinProps = {
  hotel: Hotel;
  badge: HotelBadgeKind | null;
  detail: PinDetail;
  isSelected: boolean;
};

export function HotelPin({ hotel, badge, detail, isSelected }: HotelPinProps) {
  const t = useT();
  const { name, rating, price, images } = hotel;
  return (
    <PlacePin
      name={name}
      Icon={BedIcon}
      color={PIN_COLORS.hotels}
      score={rating.average}
      photo={images[0]}
      price={price.min !== null ? formatPrice(price.min, "compact") : null}
      badge={badge && t.hotel.badge[badge]}
      detail={detail}
      isSelected={isSelected}
    />
  );
}

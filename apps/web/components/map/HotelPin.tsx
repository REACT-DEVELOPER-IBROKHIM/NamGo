import type { Hotel } from "@namgo/shared";
import { BedIcon } from "@/components/icons";
import type { HotelBadgeKind } from "@/lib/hotels";
import { formatPrice } from "@/lib/hotels";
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
  const { name, rating, price, images } = hotel;
  return (
    <PlacePin
      name={name}
      Icon={BedIcon}
      color={PIN_COLORS.hotels}
      score={rating.average}
      photo={images[0]}
      price={price.min !== null ? formatPrice(price.min, "compact") : null}
      isBadged={badge !== null}
      detail={detail}
      isSelected={isSelected}
    />
  );
}

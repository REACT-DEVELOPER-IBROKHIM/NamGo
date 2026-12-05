import type { RestaurantSummary } from "@namgo/shared";
import { RestaurantIcon } from "@/components/icons";
import { formatSpend } from "@/lib/restaurants";
import { PlacePin } from "./PlacePin";
import { PIN_COLORS } from "./pin-colors";
import type { PinDetail } from "./pin-layout";

type RestaurantPinProps = { restaurant: RestaurantSummary; detail: PinDetail; isSelected: boolean };

export function RestaurantPin({ restaurant, detail, isSelected }: RestaurantPinProps) {
  const { name, rating, price, images } = restaurant;
  return (
    <PlacePin
      name={name}
      Icon={RestaurantIcon}
      color={PIN_COLORS.restaurants}
      score={rating.average}
      photo={images[0]}
      price={formatSpend(price)}
      detail={detail}
      isSelected={isSelected}
    />
  );
}

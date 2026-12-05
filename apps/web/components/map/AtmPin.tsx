import type { Atm } from "@namgo/shared";
import { AtmIcon } from "@/components/icons";
import { useT } from "@/lib/i18n/client";
import { hoursToday } from "@/lib/restaurants";
import { PlacePin } from "./PlacePin";
import { PIN_COLORS } from "./pin-colors";
import type { PinDetail } from "./pin-layout";

type AtmPinProps = { atm: Atm; detail: PinDetail; isSelected: boolean };

// ATMs have no photos or ratings, so zoomed in the pin shows the bank and today's hours
export function AtmPin({ atm, detail, isSelected }: AtmPinProps) {
  const t = useT();
  // Pins only render in the browser, so the clock here never disagrees with the server's
  const hours = hoursToday(atm.opening_hours);
  return (
    <PlacePin
      name={t.atm.name(atm.bank)}
      Icon={AtmIcon}
      color={PIN_COLORS.atms}
      score={null}
      photo={undefined}
      price={
        hours === "always" ? t.atm.allDay : hours === "closed" ? t.restaurant.closedToday : hours
      }
      detail={detail}
      isSelected={isSelected}
    />
  );
}

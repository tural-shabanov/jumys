// Лёгкая вибрация-отклик. На устройстве (APK) — через Capacitor Haptics,
// в вебе — через navigator.vibrate (где поддерживается). Любые ошибки
// проглатываем: вибрация некритична и не должна ломать UX.

import { Capacitor } from "@capacitor/core"
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics"

const isNative = Capacitor.isNativePlatform()

/** Короткий тап-отклик при ответе на карточку. */
export async function hapticTap() {
  try {
    if (isNative) {
      await Haptics.impact({ style: ImpactStyle.Light })
    } else {
      navigator.vibrate?.(12)
    }
  } catch {
    /* игнорируем */
  }
}

/** Чуть более заметный отклик (например, для кнопок ✗/✓). */
export async function hapticMedium() {
  try {
    if (isNative) {
      await Haptics.impact({ style: ImpactStyle.Medium })
    } else {
      navigator.vibrate?.(18)
    }
  } catch {
    /* игнорируем */
  }
}

/** Успех — в конце прохождения колоды. */
export async function hapticSuccess() {
  try {
    if (isNative) {
      await Haptics.notification({ type: NotificationType.Success })
    } else {
      navigator.vibrate?.([15, 40, 25])
    }
  } catch {
    /* игнорируем */
  }
}

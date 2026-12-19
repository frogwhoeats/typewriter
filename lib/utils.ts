export function handleTimeInSeconds(time: number) {
  const H = Math.floor(time / 3600)
  const M = Math.floor((time % 3600) / 60)
  const S = Math.floor(time % 60)

  const format = (value: number) => String(value).padStart(2, "0")

  return `${format(H)}:${format(M)}:${format(S)}`
}

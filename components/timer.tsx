"use client"

import { useEffect, useState } from "react"
import { handleTimeInSeconds } from "../lib/utils"

export default function Timer() {
  const [time, setTime] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setTime((prevTime) => prevTime + 1)
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  return <div>{handleTimeInSeconds(time)}</div>
}

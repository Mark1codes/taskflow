"use client"

import { useEffect, useRef } from "react"
import { BrandLogo } from "@/components/layout/brand-logo"
import styles from "./sign-out-screen.module.css"

export function SignOutScreen() {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const screen = dialog.current!
    screen.showModal()
    return () => screen.close()
  }, [])

  return (
    <dialog ref={dialog} aria-labelledby="sign-out-status" onCancel={e => e.preventDefault()}
      className={styles.screen}>
      <div className={styles.content}>
        <div className={styles.stack} aria-hidden="true">
          <div className={styles.sheet} />
          <div className={styles.sheet} />
          <div className={styles.sheet}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="11" fill="#178454" />
              <path d="m7 12 3.3 3.3L17 8.6" stroke="white" strokeWidth="2.1"
                strokeLinecap="round" strokeLinejoin="round" pathLength="1" />
            </svg>
            <span />
          </div>
        </div>
        <BrandLogo className="w-[128px] dark:hidden" />
        <BrandLogo light className="hidden w-[128px] dark:block" />
        <p id="sign-out-status" role="status">Signing out…</p>
      </div>
    </dialog>
  )
}

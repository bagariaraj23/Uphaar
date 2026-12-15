"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatInr } from "@/lib/money";

export type UpiPayStart = {
  mode: "upi_p2p";
  contributionId: string;
  amountPaise: number;
  upiId: string;
  payeeName: string;
  payUri: string;
  note: string;
};

/** Shows VPA + open UPI apps. No automatic confirmation — receiver confirms later. */
export function UpiPayPanel({
  started,
  onDone,
}: {
  started: UpiPayStart;
  onDone?: () => void;
}) {
  const [copied, setCopied] = useState(false);

  async function copyVpa() {
    try {
      await navigator.clipboard.writeText(started.upiId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-border p-4" data-testid="upi-pay-panel">
      <p className="text-sm font-medium">Pay {started.payeeName} on UPI</p>
      <p className="text-2xl font-medium">{formatInr(started.amountPaise)}</p>
      <p className="break-all font-mono text-sm">{started.upiId}</p>
      <p className="text-xs leading-5 text-muted-foreground">
        Opens GPay, PhonePe, or another UPI app on your phone. Uphaar cannot see whether the transfer succeeded — they will confirm when the money arrives.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" className="h-10" onClick={() => { window.location.href = started.payUri; }}>
          Open UPI app
        </Button>
        <Button type="button" variant="outline" className="h-10" onClick={() => void copyVpa()}>
          {copied ? "Copied" : "Copy UPI id"}
        </Button>
        {onDone ? (
          <Button type="button" variant="outline" className="h-10" onClick={onDone}>
            Done
          </Button>
        ) : null}
      </div>
    </div>
  );
}

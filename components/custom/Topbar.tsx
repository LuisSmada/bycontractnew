"use client";

import Image from "next/image";
import { useMemo } from "react";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { useAppSelector } from "@/src/store/reduxHooks";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { SettingsIcon, LogOutIcon, ChevronDown } from "lucide-react";
import { useGuardedRouter } from "@/src/navigation/NavigationGuard";

import { currentUserSelector } from "@/src/store/api/authApiSlice";
import { useSignOut } from "@/src/helpers/useSignOut";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { subscriptionStatusDataSelector } from "@/src/store/api/subscriptionsApiSlice";
import {
  assertsNonNullable,
  calculateSubscriptionDaysLeft,
} from "@/src/helpers/generic";
import { ESubscriptionStatus } from "@/src/types/apiResponseType";
import { EUserRole } from "@/src/model/entities";

export const Topbar = () => {
  const guardedRouter = useGuardedRouter();
  const currentUser = useAppSelector(currentUserSelector);
  assertsNonNullable(currentUser);
  const subscriptionStatusData = useAppSelector(subscriptionStatusDataSelector);

  const { signOut, isLoading } = useSignOut();

  // const [isSearchFocused, setIsSearchFocused] = useState(false);

  const avatarInitials = useMemo(() => {
    const firstName = currentUser["firstName"];
    const lastName = currentUser["lastName"];
    return `${firstName.charAt(0).toUpperCase()}${lastName.charAt(0).toUpperCase()}`;
  }, [currentUser]);

  const billingStatus = subscriptionStatusData?.status;
  const trialDaysLeft = calculateSubscriptionDaysLeft(
    subscriptionStatusData?.trialEndDate,
  );

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (err: unknown) {
      responseErrorApi(err);
    }
  };

  const getBillingBadge = () => {
    if (currentUser.role === EUserRole.SUPER_ADMIN) {
      return {
        text: "Pro",
        style: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
        dot: "bg-emerald-400",
      };
    }

    switch (billingStatus) {
      case ESubscriptionStatus.ACTIVE:
        return {
          text: "Pro",
          style: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
          dot: "bg-emerald-400",
        };
      case ESubscriptionStatus.CANCEL_AT_THE_END:
        return {
          text: "Pro · résiliation programmée",
          style: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
          dot: "bg-emerald-400",
        };
      case ESubscriptionStatus.TRIALING:
        return {
          text: `Essai : ${trialDaysLeft}j restants`,
          style: "bg-amber-500/10 text-amber-400 border-amber-500/20",
          dot: "bg-amber-400",
        };
      case ESubscriptionStatus.INCOMPLETE:
        return {
          text: "Paiement à confirmer",
          style: "bg-amber-500/10 text-amber-400 border-amber-500/20",
          dot: "bg-amber-400",
        };
      case ESubscriptionStatus.PAST_DUE:
        return {
          text: "Paiement en échec",
          style: "bg-rose-500/10 text-rose-400 border-rose-500/20",
          dot: "bg-rose-500",
        };
      case ESubscriptionStatus.CANCELED:
        return {
          text: "Abonnement résilié",
          style: "bg-rose-500/10 text-rose-400 border-rose-500/20",
          dot: "bg-rose-500",
        };
      case ESubscriptionStatus.INACTIVE:
      default:
        return {
          text: "Sans abonnement",
          style: "bg-rose-500/10 text-rose-400 border-rose-500/20",
          dot: "bg-rose-500",
        };
    }
  };

  const badge = getBillingBadge();

  return (
    <div className="fixed top-0 left-0 right-0 h-14 bg-[#0a0e1a] border-b border-ui-text flex items-center justify-between px-4 sm:px-6 z-40 shadow-md">
      <Image src={"/svg/BYC_white.svg"} alt="BYC Logo" width={53} height={53} />

      {/* <motion.div
        initial={{ width: 400 }}
        animate={{
          width: isSearchFocused ? 480 : 400,
          borderColor: isSearchFocused ? "#7440ef" : "#1e293b",
          backgroundColor: isSearchFocused
            ? "#0f172a"
            : "rgba(15, 23, 42, 0.6)",
        }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="hidden md:flex items-center gap-3 border rounded-xl px-4 py-1.5 transition-shadow shadow-sm"
        style={{
          boxShadow: isSearchFocused
            ? "0 0 0 2px rgba(49, 46, 129, 0.5)"
            : "none",
        }}
      >
        <Search className="w-4 h-4 text-ui-textSubtle/80" />
        <input
          type="text"
          id="global-search-input"
          onFocus={() => setIsSearchFocused(true)}
          onBlur={() => setIsSearchFocused(false)}
          placeholder="Rechercher ou lancer un prompt d'analyse..."
          className="w-full text-xs bg-transparent outline-none text-ui-border placeholder-ui-textSubtle"
        />
        <span className="text-[10px] text-ui-textSubtle bg-ui-text border border-ui-text/90 px-1.5 py-0.5 rounded-md font-mono">
          ⌘K
        </span>
      </motion.div> */}

      <div className="flex space-x-3 sm:space-x-5 justify-between items-center">
        <div
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold tracking-wide uppercase transition-colors cursor-default ${badge.style}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`}></span>
          {badge.text}
        </div>

        {/* <Button
          onClick={() => {}}
          className="p-2 text-ui-textSubtle/80 hover:text-white hover:bg-white/5 rounded-xl transition-all-custom relative cursor-pointer"
          title="Journaux système d'audit"
        >
          <Bell className="w-5 h-5 text-white" />
          <span
            id="notif-badge"
            className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 border-2 border-[#0a0e1a] rounded-full"
          ></span>
        </Button> */}

        <div className="h-6 w-px bg-ui-text/90 hidden md:block"></div>

        <div>
          <DropdownMenu>
            <DropdownMenuTrigger>
              <div className="flex items-center gap-3 pl-1 group cursor-pointer ">
                <Avatar>
                  {/* <AvatarImage src="https://github.com/shadcn.png" /> */}
                  <AvatarFallback>{avatarInitials}</AvatarFallback>
                  {/* <AvatarBadge className="bg-green-600 dark:bg-green-800" /> */}
                </Avatar>
                <div className="hidden sm:flex flex-col text-left">
                  <p className="text-xs font-semibold text-ui-separator group-hover:text-ui-brand transition-colors leading-none">
                    {currentUser.firstName} {currentUser.lastName}{" "}
                  </p>
                  {currentUser.role !== EUserRole.USER && (
                    <span className="text-[10px] text-ui-textSubtle mt-1">
                      {currentUser.role}
                    </span>
                  )}
                </div>
                <ChevronDown className="text-ui-separator w-3" />
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className={
                "mt-2 dropdown-menu w-45 text-ui-text shadow-xl border border-ui-separator/60 p-1.5 rounded-xl"
              }
            >
              <DropdownMenuGroup>
                {/* <DropdownMenuItem
                  onClick={() => guardedRouter.push("/fr/profile")}
                  className={
                    "text-xs gap-3 font-semibold text-ui-text/80 px-3 py-2 hover:bg-ui-bg Rounded-lg  cursor-pointer"
                  }
                >
                  <UserIcon />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => guardedRouter.push("/fr/billing")}
                  className={
                    "text-xs gap-3 font-semibold text-ui-text/80 px-3 py-2 hover:bg-ui-bg Rounded-lg  cursor-pointer"
                  }
                >
                  <CreditCardIcon />
                  Billing
                </DropdownMenuItem> */}
                <DropdownMenuItem
                  onClick={() => guardedRouter.push("/fr/settings")}
                  className={
                    "text-xs gap-3 font-semibold text-ui-text/80 px-3 py-2 hover:bg-ui-bg Rounded-lg  cursor-pointer"
                  }
                >
                  <SettingsIcon />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator className={"mx-2 my-1.5"} />
                <DropdownMenuItem
                  variant="destructive"
                  className={
                    "text-xs gap-3 font-semibold text-ui-text/80 px-3 py-2 hover:bg-ui-bg Rounded-lg  cursor-pointer"
                  }
                  onClick={handleLogout}
                  disabled={isLoading}
                >
                  <LogOutIcon />
                  {isLoading ? "Déconnexion..." : "Log out"}
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
};

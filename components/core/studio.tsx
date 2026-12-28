import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export function Person({name,src,small}: {name:string; src?:string; small?:boolean}) {
  const initials = name.trim().split(/\s+/).slice(0,2).map(word => word[0]).join("").toUpperCase()
  const colors = ["#e3eee7","#ede9e2","#e4e8ee","#eae5ef"]
  return <Avatar className={small ? "size-6 shrink-0" : "size-8 shrink-0"}>
    <AvatarImage src={src} referrerPolicy="no-referrer" alt="" className="object-cover"/>
    <AvatarFallback className="text-xs font-medium text-stone-900" style={{background:colors[(name.charCodeAt(0)||0)%4]}}>{initials || "?"}</AvatarFallback>
  </Avatar>
}

export function dayKey(value?:string) {
  if (!value) return ""
  if (/^\d{4}-\d\d-\d\d$/.test(value)) return value
  const d = new Date(value)
  return Number.isNaN(+d) ? "" : localKey(d)
}

export function localKey(d:Date) {
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")
}

export function dayLabel(key:string) {
  const d = new Date()
  if (!key) return "Undated"
  if (localKey(d)===key) return "Today"
  d.setDate(d.getDate()-1)
  if (localKey(d)===key) return "Yesterday"
  return new Date(key+"T12:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})
}

export function byDay<T extends {timestamp?:string}>(items:T[]) {
  const groups = new Map<string,T[]>()
  for(const item of items){
    const key = dayKey(item.timestamp)
    if(!groups.has(key)) groups.set(key,[])
    groups.get(key)!.push(item)
  }
  return Array.from(groups)
}

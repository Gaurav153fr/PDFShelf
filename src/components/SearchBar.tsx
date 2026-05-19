import { Search } from "lucide-react"
import { InputGroup, InputGroupAddon, InputGroupInput } from "./ui/input-group"
import { Dispatch, SetStateAction } from "react"


export function SearchBar({setSearch,total}:{setSearch:Dispatch<SetStateAction<string>>,total:number}) {
  return (
    <InputGroup className="max-w-xs" >
      <InputGroupInput placeholder="Search..."  onChange={(e) => setSearch(e.target.value)} />
      <InputGroupAddon>
      <Search />
      </InputGroupAddon>
      <InputGroupAddon align="inline-end">{total} results</InputGroupAddon>
    </InputGroup>
  )
}

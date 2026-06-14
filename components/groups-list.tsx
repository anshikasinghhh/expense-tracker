import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChevronRight } from 'lucide-react'

interface Group {
  id: string
  name: string
  description?: string
  createdAt?: Date
}

interface GroupsListProps {
  groups: Group[]
  onGroupClick: (groupId: string) => void
}

export default function GroupsList({ groups, onGroupClick }: GroupsListProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {groups.map((group) => (
        <Card
          key={group.id}
          className="cursor-pointer transition-all hover:border-primary hover:shadow-lg"
          onClick={() => onGroupClick(group.id)}
        >
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              {group.name}
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </CardTitle>
            {group.description && (
              <CardDescription>{group.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Created{' '}
              {group.createdAt
                ? new Date(group.createdAt).toLocaleDateString()
                : 'recently'}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

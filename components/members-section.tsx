'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { addGroupMember, removeGroupMember } from '@/app/actions/groups'
import { Trash2 } from 'lucide-react'

interface Member {
  id: string
  userId: string
  groupId: string
  joinedAt: Date
  leftAt?: Date
}

interface MembersSectionProps {
  groupId: string
  members: Member[]
  onMembersChange: () => void
}

export default function MembersSection({
  groupId,
  members,
  onMembersChange,
}: MembersSectionProps) {
  const [newMemberId, setNewMemberId] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [removingId, setRemovingId] = useState<string | null>(null)
  const { toast } = useToast()

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!newMemberId.trim()) {
      toast({
        title: 'Error',
        description: 'Member ID is required',
        variant: 'destructive',
      })
      return
    }

    setIsAdding(true)
    try {
      await addGroupMember(groupId, newMemberId)
      toast({ title: 'Success', description: 'Member added' })
      setNewMemberId('')
      onMembersChange()
    } catch (error) {
      toast({
        title: 'Error',
        description:
          error instanceof Error ? error.message : 'Failed to add member',
        variant: 'destructive',
      })
    } finally {
      setIsAdding(false)
    }
  }

  const handleRemoveMember = async (userId: string) => {
    setRemovingId(userId)
    try {
      await removeGroupMember(groupId, userId)
      toast({ title: 'Success', description: 'Member removed' })
      onMembersChange()
    } catch (error) {
      toast({
        title: 'Error',
        description:
          error instanceof Error ? error.message : 'Failed to remove member',
        variant: 'destructive',
      })
    } finally {
      setRemovingId(null)
    }
  }

  const activeMembers = members.filter((m) => !m.leftAt)

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Add Member</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddMember} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="member-id">Member ID</Label>
              <Input
                id="member-id"
                placeholder="Enter user ID"
                value={newMemberId}
                onChange={(e) => setNewMemberId(e.target.value)}
                disabled={isAdding}
              />
            </div>
            <Button type="submit" disabled={isAdding}>
              {isAdding ? 'Adding...' : 'Add Member'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Active Members ({activeMembers.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {activeMembers.length > 0 ? (
            <div className="space-y-2">
              {activeMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <div>
                    <p className="font-medium">{member.userId.substring(0, 8)}</p>
                    <p className="text-sm text-muted-foreground">
                      Joined {new Date(member.joinedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveMember(member.userId)}
                    disabled={removingId === member.userId}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">No members in this group yet</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

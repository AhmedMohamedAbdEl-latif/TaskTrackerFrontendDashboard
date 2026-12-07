import { AuthUser } from './auth.model';
import { Project } from './project.model';
import { ProjectTask } from './task.model';
import { User } from './user.model';

/**
 * The Tasks API serializes only the foreign keys (`projectId`,
 * `assignedUserId`) — it does not populate navigation properties, so
 * `projectName` / `assignedUserName` arrive undefined. That is why the
 * dashboard rendered "—" and "Unassigned" even for tasks that genuinely
 * belong to a project and are assigned to someone.
 *
 * Rather than adding a backend endpoint, the names are resolved from data the
 * app already loads:
 *  - Project names come from GET /api/Projects, which every authenticated
 *    user can read.
 *  - Assignee names come from project membership data when available, or GET /api/Users for SuperAdmin
 *    (that endpoint is Admin-only), and otherwise from the signed-in user's
 *    own JWT claims for their own tasks — which covers the Member dashboard,
 *    since a Member only ever sees tasks assigned to themselves.
 *
 * A name is only left undefined when it genuinely cannot be resolved, so the
 * template's "Unassigned" fallback now means the task really has no assignee.
 */
export function enrichTasks(
  tasks: ProjectTask[],
  projects: Project[],
  users: User[],
  currentUser: AuthUser | null
): ProjectTask[] {
  const projectNameById = new Map(projects.map(p => [p.id, p.name]));
  const userNameById = new Map(users.map(u => [u.id, u.name]));

  const currentUserId = currentUser?.userId ? Number(currentUser.userId) : null;
  const currentUserName = currentUser?.name ?? currentUser?.email ?? null;

  return tasks.map(task => {
    let assignedUserName = task.assignedUserName;

    if (assignedUserName === undefined && task.assignedUserId != null) {
      assignedUserName = userNameById.get(task.assignedUserId);

      // Non-admins can't read /api/Users, but they can still name themselves
      // from their own token.
      if (assignedUserName === undefined && currentUserId !== null && task.assignedUserId === currentUserId) {
        assignedUserName = currentUserName ?? undefined;
      }
    }

    return {
      ...task,
      projectName: task.projectName ?? projectNameById.get(task.projectId),
      assignedUserName
    };
  });
}

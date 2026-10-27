import { accountStorage } from '../services/account-storage';
import { ExerciseType, getExerciseName } from "./therapy-sessions";

const ASSIGNMENTS_KEY = "therapy_assignments";

export type ExerciseAssignment = {
  id: string;
  exerciseType: ExerciseType;
  exerciseName: string;
  assignedDate: string;
  dueDate: string;
  completed: boolean;
  completedDate?: string;
  goal?: string; // Optional description like "Practice 10 times"
};

// Get all assignments
export async function getAssignments(): Promise<ExerciseAssignment[]> {
  const AsyncStorage = accountStorage();
  try {
    const data = await AsyncStorage.getItem(ASSIGNMENTS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Error getting assignments:", error);
    return [];
  }
}

// Add a new assignment
export async function addAssignment(
  exerciseType: ExerciseType,
  dueDate: string,
  goal?: string,
): Promise<void> {
  const AsyncStorage = accountStorage();
  try {
    const assignments = await getAssignments();
    const newAssignment: ExerciseAssignment = {
      id: `assignment_${Date.now()}`,
      exerciseType,
      exerciseName: getExerciseName(exerciseType),
      assignedDate: new Date().toISOString(),
      dueDate,
      completed: false,
      goal,
    };
    assignments.push(newAssignment);
    await AsyncStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(assignments));
  } catch (error) {
    console.error("Error adding assignment:", error);
  }
}

// Mark assignment as completed
export async function completeAssignment(assignmentId: string): Promise<void> {
  const AsyncStorage = accountStorage();
  try {
    const assignments = await getAssignments();
    const updated = assignments.map((a) =>
      a.id === assignmentId
        ? { ...a, completed: true, completedDate: new Date().toISOString() }
        : a,
    );
    await AsyncStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error("Error completing assignment:", error);
  }
}

// Get pending assignments
export async function getPendingAssignments(): Promise<ExerciseAssignment[]> {
  const assignments = await getAssignments();
  return assignments.filter((a) => !a.completed);
}

// Get completed assignments
export async function getCompletedAssignments(): Promise<ExerciseAssignment[]> {
  const assignments = await getAssignments();
  return assignments.filter((a) => a.completed);
}

// Initialize default assignments for new users
export async function initializeDefaultAssignments(): Promise<void> {
  const existing = await getAssignments();
  if (existing.length > 0) return; // Already initialized

  const today = new Date();
  const threeDaysLater = new Date(today);
  threeDaysLater.setDate(today.getDate() + 3);
  const oneWeekLater = new Date(today);
  oneWeekLater.setDate(today.getDate() + 7);

  // Add default assignments
  await addAssignment(
    "sound",
    threeDaysLater.toISOString(),
    "Practice /s/ and /z/ sounds",
  );
  await addAssignment(
    "word",
    threeDaysLater.toISOString(),
    "Practice 10 common words",
  );
  await addAssignment(
    "breathing",
    oneWeekLater.toISOString(),
    "Complete 5-minute breathing exercise",
  );
}

// Delete an assignment
export async function deleteAssignment(assignmentId: string): Promise<void> {
  const AsyncStorage = accountStorage();
  try {
    const assignments = await getAssignments();
    const filtered = assignments.filter((a) => a.id !== assignmentId);
    await AsyncStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error("Error deleting assignment:", error);
  }
}

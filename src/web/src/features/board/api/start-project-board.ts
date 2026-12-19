import {
  createBoard,
  createCard,
  updateCard,
} from "@/features/board/api/board-api"
/**
 * Gives a new project its lists and, with a target date, its milestone.
 * The milestone is a card in the first list, so the forecast can start at once.
 */
export async function startProjectBoard(
  accessToken: string,
  workspaceId: string,
  projectId: string,
  {
    name,
    listTitles,
    milestone,
  }: {
    name: string
    listTitles: string[]
    milestone?: { title: string; targetDate: string }
  }
) {
  let board = await createBoard(accessToken, workspaceId, projectId, {
    name,
    template: "CUSTOM",
    customListTitles: listTitles,
  })

  if (!milestone || board.lists.length === 0) {
    return board
  }

  const [firstList] = board.lists
  board = await createCard(
    accessToken,
    workspaceId,
    projectId,
    board.id,
    firstList.id,
    { title: milestone.title }
  )
  const card = board.lists[0].cards.find(
    (item) => item.title === milestone.title
  )

  return card
    ? updateCard(accessToken, workspaceId, projectId, board.id, card.id, {
        title: card.title,
        milestoneDate: milestone.targetDate,
      })
    : board
}

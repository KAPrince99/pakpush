export type ActionSuccess<T> = {
  success: true;
  data: T;
};

export type ActionFailure = {
  success: false;
  error: {
    message: string;
    code: string;
  };
};

export type ActionResult<T> = ActionSuccess<T> | ActionFailure;

export function actionSuccess<T>(data: T): ActionSuccess<T> {
  return { success: true, data };
}

export function actionFailure(
  message: string,
  code = "INTERNAL",
): ActionFailure {
  return {
    success: false,
    error: { message, code },
  };
}

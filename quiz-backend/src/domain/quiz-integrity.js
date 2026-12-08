import {Prisma} from '@prisma/client';
import ApiError from '../utils/ApiError.js';

export function quizVisibility(actor,requestedMajor) {
  const elevated=['ADMIN','TEACHER'].includes(actor?.role);
  const filter=requestedMajor?{OR:[{majorScope:'ALL_MAJORS'},{quizMajors:{some:{majorId:requestedMajor}}}]}:{};
  if(elevated)return filter;
  const entitlement=actor?{OR:[{majorScope:'ALL_MAJORS'},...(actor.majorId?[{quizMajors:{some:{majorId:actor.majorId}}}]:[]),{authorId:actor.id}]}:{majorScope:'ALL_MAJORS'};
  return requestedMajor?{AND:[entitlement,filter]}:entitlement;
}

export async function assertQuizDefinitionEditable(tx,quizId,schema='public') {
  if(!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(schema))throw new Error('Invalid database schema');
  const rows=await tx.$queryRaw(Prisma.sql`SELECT id, "updatedAt" FROM ${Prisma.raw(`"${schema}"."Quiz"`)} WHERE id = ${quizId} FOR UPDATE`);
  if(await tx.quizAttempt.count({where:{quizId}}))throw new ApiError(409,'Đề đã có lượt làm bài. Hãy tạo bản sao để chỉnh sửa và giữ nguyên lịch sử.');
  if(!rows[0])throw new ApiError(404,'Không tìm thấy đề thi.');
  const updatedAt=new Date(Math.max(Date.now(),new Date(rows[0].updatedAt).getTime()+1));
  await tx.quiz.update({where:{id:quizId},data:{updatedAt}});
  return updatedAt;
}

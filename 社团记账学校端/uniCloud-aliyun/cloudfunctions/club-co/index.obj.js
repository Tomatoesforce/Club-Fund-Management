const db = uniCloud.database();
const dbCmd = db.command;

const COLLECTIONS = {
	clubs: 'club-clubs',
	members: 'club-members',
	transactions: 'club-transactions',
	requests: 'club-requests',
	logs: 'club-logs',
	messages: 'club-messages',
	config: 'club-config'
};

module.exports = {
	_before: function() {
		this.collections = COLLECTIONS;
	},
	_after: function(error, result) {
		if (error) {
			console.error(error);
			if (error instanceof Error) {
				return { errCode: 'error', errMsg: error.message };
			}
			if (error.errCode) return error;
			throw error;
		}
		return result;
	},

	/**
	 * 获取仪表盘统计数据
	 */
	async getDashboardStats() {
		const clubCount = await db.collection(this.collections.clubs).count();
		const { total: studentTotal } = await db.collection('club-students').count();
		const { total: membershipTotal } = await db.collection(this.collections.members).count();
		const memberCount = studentTotal || membershipTotal || 0;
		console.log('DEBUG memberCount:', memberCount, 'studentTotal:', studentTotal, 'membershipTotal:', membershipTotal);
		const transactionCount = await db.collection(this.collections.transactions).count();

		const now = new Date();
		const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
		const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

		const monthTransactions = await db.collection(this.collections.transactions)
			.where({
				date: dbCmd.gte(monthStart.getTime()).and(dbCmd.lte(monthEnd.getTime())),
				status: 'approved'
			}).get();

		let monthExpense = 0;
		for (const t of monthTransactions.data) {
			if (t.type === 'expense') monthExpense += t.amount;
		}

		const pendingTransactions = await db.collection(this.collections.transactions)
			.where({ status: 'pending' }).count();

		const pendingRequests = await db.collection(this.collections.requests)
			.where({ status: 'pending' }).count();

		const { data: clubs } = await db.collection(this.collections.clubs)
			.field({ name: true, budget: true })
			.get();

		const clubBudgetUsage = [];
		for (const club of clubs) {
			const { data: clubTx } = await db.collection(this.collections.transactions)
				.where({
					clubId: club._id,
					date: dbCmd.gte(monthStart.getTime()).and(dbCmd.lte(monthEnd.getTime())),
					status: 'approved',
					type: 'expense'
				}).get();
			const spent = clubTx.reduce((sum, t) => sum + t.amount, 0);
			clubBudgetUsage.push({
				clubId: club._id,
				clubName: club.name,
				budget: club.budget || 0,
				spent,
				usageRate: club.budget ? Math.round((spent / club.budget) * 10000) / 100 : 0
			});
		}

		clubBudgetUsage.sort((a, b) => b.usageRate - a.usageRate);

		return {
			clubCount: clubCount.total,
			memberCount,
			transactionCount: transactionCount.total,
			monthExpense,
			monthTransactionCount: monthTransactions.data.length,
			pendingTransactions: pendingTransactions.total,
			pendingRequests: pendingRequests.total,
			clubBudgetUsage
		};
	},

	/**
	 * 获取社团详情（含成员和交易汇总）
	 * @param {string} clubId
	 */
	async getClubDetail(clubId) {
		const { data: clubs } = await db.collection(this.collections.clubs)
			.where({ _id: clubId }).get();
		if (!clubs.length) return null;
		const club = clubs[0];

		const { data: members } = await db.collection(this.collections.members)
			.where({ clubId, status: dbCmd.neq(1) })
			.get();

		const { data: recentTx } = await db.collection(this.collections.transactions)
			.where({ clubId })
			.orderBy('date', 'desc')
			.limit(20)
			.get();

		const { data: allTx } = await db.collection(this.collections.transactions)
			.where({ clubId, status: 'approved' })
			.get();

		let totalExpense = 0;
		for (const t of allTx) {
			if (t.type === 'expense') totalExpense += t.amount;
		}

		return {
			club,
			memberCount: members.length,
			members,
			recentTransactions: recentTx,
			totalExpense,
			budget: club.budget || 0,
			budgetUsageRate: club.budget ? Math.round((totalExpense / club.budget) * 10000) / 100 : 0
		};
	},

	/**
	 * 获取交易报表（按日期范围筛选）
	 * @param {object} params
	 */
	async getTransactionsReport(params = {}) {
		const where = {};
		if (params.clubId) where.clubId = params.clubId;
		if (params.status) where.status = params.status;
		if (params.category) where.category = params.category;
		if (params.startDate || params.endDate) {
			const dateCondition = {};
			if (params.startDate) dateCondition.$gte = params.startDate;
			if (params.endDate) dateCondition.$lte = params.endDate;
			where.date = dateCondition;
		}

		const page = params.page || 1;
		const pageSize = params.pageSize || 20;
		const skip = (page - 1) * pageSize;
		const orderBy = params.orderBy || 'date';
		const orderDir = params.orderDir || 'desc';

		const countResult = await db.collection(this.collections.transactions)
			.where(where).count();

		const dataResult = await db.collection(this.collections.transactions)
			.where(where)
			.orderBy(orderBy, orderDir)
			.skip(skip)
			.limit(pageSize)
			.get();

		return {
			data: dataResult.data,
			total: countResult.total,
			page,
			pageSize,
			totalPages: Math.ceil(countResult.total / pageSize)
		};
	},

	/**
	 * 清理侧边栏菜单数据 + 初始化社团菜单项
	 */
	async cleanupMenus() {
		const clubMenuDefs = [
			{ menu_id: 'club_dashboard', name: '数据概览', icon: '', url: '/pages/index/index', sort: 2000, parent_id: '', permission: [], enable: true, create_date: 1710000000001 },
			{ menu_id: 'club_club_list', name: '社团管理', icon: '', url: '/pages/club/list', sort: 2010, parent_id: '', permission: [], enable: true, create_date: 1710000000002 },
			{ menu_id: 'club_member_list', name: '成员管理', icon: '', url: '/pages/club/member-list', sort: 2020, parent_id: '', permission: [], enable: true, create_date: 1710000000003 },
			{ menu_id: 'club_transaction_list', name: '财务管理', icon: '', url: '/pages/club/transaction-list', sort: 2030, parent_id: '', permission: [], enable: true, create_date: 1710000000004 },
			{ menu_id: 'club_request_list', name: '入社审批', icon: '', url: '/pages/club/request-list', sort: 2040, parent_id: '', permission: [], enable: true, create_date: 1710000000005 },
			{ menu_id: 'club_log_list', name: '操作日志', icon: '', url: '/pages/club/log-list', sort: 2050, parent_id: '', permission: [], enable: true, create_date: 1710000000006 },
			{ menu_id: 'club_config', name: '学校配置', icon: '', url: '/pages/club/config', sort: 2060, parent_id: '', permission: [], enable: true, create_date: 1710000000007 }
		];
		const clubItemIds = clubMenuDefs.map(d => d.menu_id);
		const keepIds = [
			'index', 'system_management', 'system_user', 'system_role',
			'system_permission', 'system_menu',
			...clubItemIds
		];

		// 1. 删除无关菜单
		await db.collection('opendb-admin-menus')
			.where({ menu_id: dbCmd.nin(keepIds) })
			.remove();

		// 2. 创建或更新社团菜单项（upsert）
		for (const def of clubMenuDefs) {
			const { data: existing } = await db.collection('opendb-admin-menus')
				.where({ menu_id: def.menu_id })
				.get();

			if (existing && existing.length > 0) {
				await db.collection('opendb-admin-menus').doc(existing[0]._id).update({
					parent_id: '',
					name: def.name,
					url: def.url,
					sort: def.sort
				});
			} else {
				await db.collection('opendb-admin-menus').add(def);
			}
		}

		// 3. 删除旧的"社团管理"父级文件夹
		await db.collection('opendb-admin-menus')
			.where({ menu_id: 'club_management' })
			.remove();

		return {
			errCode: 0,
			errMsg: '菜单已清理，社团菜单已初始化并提升为一级菜单'
		};
	},

	/**
	 * 获取交易详情（含社团名称）
	 * @param {string} id
	 */
	async getTransactionDetail(id) {
		const { data: txData } = await db.collection(this.collections.transactions)
			.where({ _id: id })
			.get();
		if (!txData || !txData.length) return null;
		const tx = txData[0];

		// 查询社团名称
		let clubName = '';
		if (tx.clubId) {
			const { data: clubs } = await db.collection(this.collections.clubs)
				.where({ _id: tx.clubId })
				.field({ name: true })
				.get();
			if (clubs && clubs.length) clubName = clubs[0].name;
		}

		return {
			...tx,
			clubName
		};
	},

	/**
	 * 批量查询社团名称
	 * @param {string[]} clubIds
	 * @returns {object} clubId -> name 映射
	 */
	async lookupClubs(clubIds) {
		if (!clubIds || !clubIds.length) return {};
		const { data: clubs } = await db.collection(this.collections.clubs)
			.where({ _id: dbCmd.in(clubIds) })
			.field({ _id: true, name: true })
			.get();
		const result = {};
		for (const c of clubs) result[c._id] = c.name;
		return result;
	},

	/**
	 * 批量查询学生显示名
	 * @param {string[]} studentIds
	 * @returns {object} userId -> displayName 映射
	 */
	async lookupStudents(studentIds) {
		if (!studentIds || !studentIds.length) return {};
		const { data: students } = await db.collection('club-students')
			.where({ _id: dbCmd.in(studentIds) })
			.field({ _id: true, displayName: true, username: true })
			.get();
		const result = {};
		for (const s of students) result[s._id] = s.displayName || s.username || s._id;
		return result;
	},

	/**
	 * 获取学校配置,

	/**
	 * 获取学校配置
	 * @param {string} key
	 */
	async getConfig(key) {
		const { data } = await db.collection(this.collections.config)
			.where({ key }).get();
		return data.length ? data[0] : null;
	},

	/**
	 * 设置学校配置
	 * @param {string} key
	 * @param {string} value
	 * @param {string} description
	 */
	async setConfig(key, value, description) {
		const existing = await this.getConfig(key);
		const data = {
			value,
			description: description || '',
			updatedAt: Date.now()
		};
		if (existing) {
			await db.collection(this.collections.config).doc(existing._id).update(data);
		} else {
			await db.collection(this.collections.config).add({
				key,
				...data
			});
		}
		return { errCode: 0, errMsg: '保存成功' };
	}
};

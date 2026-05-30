<template>
	<view class="fix-top-window">
		<view class="uni-header">
			<uni-stat-breadcrumb class="uni-stat-breadcrumb-on-phone" />
			<view class="uni-group">
				<button class="uni-button hide-on-phone" type="default" size="mini" @click="search">搜索</button>
				<download-excel class="hide-on-phone" :fields="exportExcel.fields" :data="exportExcelData"
					:type="exportExcel.type" :name="exportExcel.filename">
					<button class="uni-button" type="primary" size="mini">导出Excel</button>
				</download-excel>
			</view>
		</view>
		<view style="padding: 12px 15px; background: #fff; border-bottom: 1px solid #ebeef5; font-size: 16px; font-weight: 600; color: #333;">财务管理</view>
		<view class="uni-container">
			<unicloud-db ref="udb" collection="club-transactions" :where="where" page-data="replace"
				:orderby="orderby" :getcount="true" :page-size="options.pageSize"
				:page-current="options.pageCurrent" v-slot:default="{ data, pagination, loading, error, options: dbOptions }"
				loadtime="manual" @load="onqueryload">
				<uni-table ref="table" :loading="loading" border stripe @selection-change="selectionChange">
					<uni-tr>
						<uni-th align="center">所属社团</uni-th>
						<uni-th align="center" sortable @sort-change="sortChange($event, 'amount')">金额(元)</uni-th>
						<uni-th align="center" filter-type="select" :filter-data="options.filterData.type_localdata"
							@filter-change="filterChange($event, 'type')">类型</uni-th>
						<uni-th align="center" filter-type="select" :filter-data="options.filterData.category_localdata"
							@filter-change="filterChange($event, 'category')">分类</uni-th>
						<uni-th align="center" filter-type="select" :filter-data="options.filterData.status_localdata"
							@filter-change="filterChange($event, 'status')">状态</uni-th>
						<uni-th align="center">描述</uni-th>
						<uni-th align="center">操作人</uni-th>
						<uni-th align="center" sortable @sort-change="sortChange($event, 'date')">发生日期</uni-th>
						<uni-th align="center">操作</uni-th>
					</uni-tr>
					<uni-tr v-for="(item,index) in data" :key="index">
						<uni-td align="center">{{getClubName(item)}}</uni-td>
						<uni-td align="center">¥{{ (item.amount / 100).toFixed(2) }}</uni-td>
						<uni-td align="center">{{ item.type === 'expense' ? '支出' : '收入' }}</uni-td>
						<uni-td align="center">{{ item.category }}</uni-td>
						<uni-td align="center">{{ item.status }}</uni-td>
						<uni-td align="center">{{ item.description || '-' }}</uni-td>
						<uni-td align="center">{{ item.operatorName }}</uni-td>
						<uni-td align="center"><uni-dateformat :date="item.date"></uni-dateformat></uni-td>
						<uni-td align="center">
							<button @click="navigateTo('./transaction-detail?id=' + item._id)" class="uni-button" size="mini" type="primary">详情</button>
						</uni-td>
					</uni-tr>
				</uni-table>
				<view class="uni-pagination-box">
					<uni-pagination show-icon show-page-size :page-size="pagination.size" v-model="pagination.current"
						:total="pagination.count" @change="onPageChanged" @pageSizeChange="changeSize" />
				</view>
			</unicloud-db>
		</view>
	</view>
</template>

<script>
const db = uniCloud.database()
const dbCmd = db.command
const dbOrderBy = 'date desc'
const pageSize = 20
const pageCurrent = 1
const orderByMapping = { "ascending": "asc", "descending": "desc" }

export default {
	data() {
		return {
			query: '',
			where: '',
			orderby: dbOrderBy,
			selectedIndexs: [],
			options: {
				pageSize, pageCurrent,
				filterData: {
					type_localdata: [
						{ text: "支出", value: "expense" },
						{ text: "收入", value: "income" }
					],
					category_localdata: [
						{ text: "餐饮", value: "餐饮" }, { text: "交通", value: "交通" },
						{ text: "器材", value: "器材" }, { text: "场地", value: "场地" },
						{ text: "服装", value: "服装" }, { text: "奖品", value: "奖品" },
						{ text: "其他", value: "其他" }
					],
					status_localdata: [
						{ text: "待审批", value: "pending" },
						{ text: "已通过", value: "approved" },
						{ text: "已拒绝", value: "rejected" },
						{ text: "已冲销", value: "reversed" }
					]
				}
			},
			exportExcel: {
				filename: "club-transactions.xls", type: "xls",
				fields: { "所属社团": "clubName", "金额": "amount", "类型": "type", "分类": "category", "状态": "status", "操作人": "operatorName", "日期": "date" }
			},
			exportExcelData: [],
			nameMap: {}
		}
	},
	onReady() {
		this._filter = {}
		this.$refs.udb.loadData()
	},
	methods: {
		onqueryload(data) {
			const statusMap = { pending: '待审批', approved: '已通过', rejected: '已拒绝', reversed: '已冲销' }
			for (const item of data) {
				item.date = this.$formatDate(item.date)
				item.status = statusMap[item.status] || item.status
			}
			this.exportExcelData = data
			this.loadTxEnrichment(data)
		},
		async loadTxEnrichment(data) {
			try {
				const clubCo = uniCloud.importObject('club-co')
				const clubIds = [...new Set(data.map(i => i.clubId).filter(Boolean))]
				const clubMap = clubIds.length ? await clubCo.lookupClubs(clubIds) : {}
				this.nameMap = clubMap
			} catch (e) { console.error('loadTxEnrichment', e) }
		},
		getClubName(item) {
			return this.nameMap[item.clubId] || item.clubId
		},
		loadData(clear = true) { this.$refs.udb.loadData({ clear }) },
		onPageChanged(e) {
			this.selectedIndexs.length = 0
			this.$refs.table.clearSelection()
			this.$refs.udb.loadData({ current: e.current })
		},
		changeSize(pageSize) {
			this.options.pageSize = pageSize
			this.options.pageCurrent = 1
			this.$nextTick(() => this.loadData())
		},
		navigateTo(url, clear) {
			uni.navigateTo({ url, events: { refreshData: () => { this.loadData(clear) } } })
		},
		selectionChange(e) { this.selectedIndexs = e.detail.index },
		sortChange(e, name) {
			if (e.order) { this.orderby = name + ' ' + orderByMapping[e.order] }
			else { this.orderby = '' }
			this.$refs.table.clearSelection()
			this.$nextTick(() => this.$refs.udb.loadData())
		},
		filterChange(e, name) {
			this._filter[name] = { type: e.filterType, value: e.filter }
			const conditions = []
			for (const key in this._filter) {
				if (this._filter[key].value && this._filter[key].value.length) {
					conditions.push({ [key]: this._filter[key].value[0] })
				}
			}
			this.where = conditions.length ? db.command.and(conditions) : ''
			this.$nextTick(() => this.$refs.udb.loadData())
		}
	}
}
</script>
